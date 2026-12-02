package timetable

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"marvin-campus/internal/overload"
	"marvin-campus/internal/schedule"
)

const timeZone = "Asia/Omsk"

type searchInput struct {
	Kind string `json:"kind" jsonschema:"group or lecturer"`
	Term string `json:"term" jsonschema:"Group code without subgroup suffix or lecturer name"`
	Mode string `json:"mode,omitempty" jsonschema:"cache (default) or load for an explicitly requested source lookup"`
}

type weekInput struct {
	Kind string `json:"kind" jsonschema:"group or lecturer"`
	ID   int    `json:"id" jsonschema:"Canonical numeric ID from search_schedules"`
	Week string `json:"week,omitempty" jsonschema:"Monday in YYYY-MM-DD in Asia/Omsk; defaults to the current week"`
	Mode string `json:"mode,omitempty" jsonschema:"cache (default) or load for an explicitly requested source lookup"`
}

type overlapInput struct {
	GroupID        int    `json:"group_id" jsonschema:"Canonical group ID from search_schedules"`
	LecturerID     int    `json:"lecturer_id" jsonschema:"Canonical lecturer ID from search_schedules"`
	Week           string `json:"week,omitempty" jsonschema:"Monday in YYYY-MM-DD in Asia/Omsk; defaults to the current week"`
	SubgroupNumber int    `json:"subgroup_number,omitempty" jsonschema:"Public suffix, e.g. 2 for ФИТ-232/2; omit for the whole group"`
	GroupLabel     string `json:"group_label,omitempty" jsonschema:"Group name from search_schedules for the calendar link"`
	LecturerLabel  string `json:"lecturer_label,omitempty" jsonschema:"Lecturer name from search_schedules for the calendar link"`
}

type weekOutput struct {
	Result
	Week     string `json:"week"`
	TimeZone string `json:"time_zone"`
}

type overlapOutput struct {
	State     string          `json:"state"`
	Week      string          `json:"week"`
	TimeZone  string          `json:"time_zone"`
	Group     Result          `json:"group"`
	Lecturer  Result          `json:"lecturer"`
	Overlaps  []lessonOverlap `json:"overlaps"`
	Truncated bool            `json:"truncated,omitempty"`
}

func NewMCP(service Service) *mcp.Server {
	server := mcp.NewServer(&mcp.Implementation{Name: "campus-timetable", Version: "1.0.0"}, nil)
	readOnly := &mcp.ToolAnnotations{ReadOnlyHint: true}

	mcp.AddTool(server, &mcp.Tool{
		Name: "search_schedules", Description: "Find public ОмГТУ group or lecturer schedules. Ask the user to choose if several names match. NOT_CACHED means no saved result.",
		Annotations: readOnly,
	}, service.mcpSearch)
	mcp.AddTool(server, &mcp.Tool{
		Name: "get_schedule_week", Description: "Read a planned group or lecturer week and its freshness. Lesson times are minutes after midnight in Asia/Omsk. Use load only to fulfil an explicit request.",
		Annotations: readOnly,
	}, service.mcpWeek)
	mcp.AddTool(server, &mcp.Tool{
		Name: "compare_lesson_overlaps", Description: "Find classes of one group or subgroup and one lecturer that intersect in the requested week. Uses cached weeks. Follow up with get_schedule_week for a missing input when a user asks to load it.",
		Annotations: readOnly,
	}, service.mcpOverlaps)
	return server
}

func (s Service) mcpSearch(ctx context.Context, _ *mcp.CallToolRequest, input searchInput) (*mcp.CallToolResult, any, error) {
	if !mcpKind(input.Kind) {
		return nil, nil, mcpError(ErrInvalid)
	}
	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	result, err := s.Search(ctx, input.Kind, strings.TrimSpace(input.Term), mcpMode(input.Mode))
	if err != nil {
		return nil, nil, mcpError(err)
	}
	return nil, s.mcpFreshness(result), nil
}

func (s Service) mcpWeek(ctx context.Context, _ *mcp.CallToolRequest, input weekInput) (*mcp.CallToolResult, any, error) {
	if !mcpKind(input.Kind) {
		return nil, nil, mcpError(ErrInvalid)
	}
	week := s.mcpWeekStart(input.Week)
	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	result, err := s.ScheduleWeek(ctx, input.Kind, input.ID, week, mcpMode(input.Mode))
	if err != nil {
		return nil, nil, mcpError(err)
	}
	return nil, weekOutput{Result: s.mcpFreshness(result), Week: week, TimeZone: timeZone}, nil
}

func (s Service) mcpOverlaps(ctx context.Context, _ *mcp.CallToolRequest, input overlapInput) (*mcp.CallToolResult, overlapOutput, error) {
	out := overlapOutput{State: "INCOMPLETE", Week: s.mcpWeekStart(input.Week), TimeZone: timeZone}
	if input.SubgroupNumber < 0 || input.SubgroupNumber > 99 ||
		utf8.RuneCountInString(input.GroupLabel) > 160 || utf8.RuneCountInString(input.LecturerLabel) > 160 {
		return nil, out, mcpError(ErrInvalid)
	}
	var group schedule.Week
	var lecturer schedule.ResourceWeek
	groupResult, groupErr := s.ScheduleWeek(ctx, "group", input.GroupID, out.Week, "cache")
	lecturerResult, lecturerErr := s.ScheduleWeek(ctx, "lecturer", input.LecturerID, out.Week, "cache")
	if errors.Is(groupErr, ErrInvalid) || errors.Is(lecturerErr, ErrInvalid) {
		return nil, out, mcpError(ErrInvalid)
	}
	out.Group = s.mcpInput(groupResult, groupErr, &group)
	out.Lecturer = s.mcpInput(lecturerResult, lecturerErr, &lecturer)
	if out.Group.State == "READY" && (group.GroupID != input.GroupID || group.Lessons == nil) {
		out.Group.State = "UNAVAILABLE"
	}
	if out.Lecturer.State == "READY" && (lecturer.Kind != "lecturer" || lecturer.ID != input.LecturerID || lecturer.Lessons == nil) {
		out.Lecturer.State = "UNAVAILABLE"
	}
	if out.Group.State != "READY" || out.Lecturer.State != "READY" {
		return nil, out, nil
	}
	lessons, ok := subgroupLessons(group, input.SubgroupNumber)
	if !ok {
		out.Group.State = "SUBGROUP_UNRESOLVED"
		return nil, out, nil
	}
	out.State = "READY"
	out.Overlaps, out.Truncated = classOverlaps(lessons, lecturer.Lessons, 40)
	for i := range out.Overlaps {
		out.Overlaps[i].URL = input.calendarURL(out.Overlaps[i].Date)
	}
	return nil, out, nil
}

func (s Service) mcpInput(result Result, err error, target any) Result {
	if err != nil {
		return Result{State: "UNAVAILABLE", Source: "RUZ_PLANNED", Mode: "cache", Membership: "DISPLAY_ONLY"}
	}
	result = s.mcpFreshness(result)
	if result.State == "READY" && json.Unmarshal(result.Data, target) != nil {
		result.State = "UNAVAILABLE"
	}
	result.Data = nil
	return result
}

func (s Service) mcpFreshness(result Result) Result {
	if result.State == "READY" && s.Cache.Now().After(result.ExpiresAt.Add(24*time.Hour)) {
		result.State, result.Data, result.SnapshotRef = "EXPIRED", nil, ""
	}
	return result
}

func (s Service) mcpWeekStart(week string) string {
	if week == "" {
		return schedule.Monday(s.Cache.Now().In(s.Location)).Format(time.DateOnly)
	}
	return week
}

func mcpKind(kind string) bool { return kind == "group" || kind == "lecturer" }

func mcpMode(mode string) string {
	if mode == "" {
		return "cache"
	}
	return mode
}

func mcpError(err error) error {
	switch {
	case errors.Is(err, ErrInvalid):
		return errors.New("invalid timetable request; check the kind, ID, Monday, subgroup or lookup mode")
	case errors.Is(err, overload.ErrBusy):
		return errors.New("the timetable source is busy; retry later")
	default:
		return errors.New("timetable data is unavailable")
	}
}

type calendarSelection struct {
	Kind           string `json:"kind"`
	ID             int    `json:"id"`
	Label          string `json:"label"`
	SubgroupNumber int    `json:"subgroupNumber,omitempty"`
}

func (input overlapInput) calendarURL(date string) string {
	values := url.Values{"d": {date}, "v": {"presence"}}
	groupLabel, lecturerLabel := strings.TrimSpace(input.GroupLabel), strings.TrimSpace(input.LecturerLabel)
	if groupLabel == "" {
		groupLabel = fmt.Sprintf("Группа %d", input.GroupID)
	}
	if lecturerLabel == "" {
		lecturerLabel = fmt.Sprintf("Преподаватель %d", input.LecturerID)
	}
	selections := []calendarSelection{
		{"group", input.GroupID, groupLabel, input.SubgroupNumber},
		{"lecturer", input.LecturerID, lecturerLabel, 0},
	}
	for _, selection := range selections {
		encoded, _ := json.Marshal(selection)
		values.Add("s", string(encoded))
	}
	return "https://campus.kreoniz.ru/compare?" + values.Encode()
}
