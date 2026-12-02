package timetable

import (
	"cmp"
	"regexp"
	"slices"
	"strconv"

	"marvin-campus/internal/schedule"
)

type lessonOverlap struct {
	Date     string          `json:"date"`
	Start    int             `json:"start"`
	End      int             `json:"end"`
	Relation string          `json:"relation"`
	Group    schedule.Lesson `json:"group_lesson"`
	Lecturer schedule.Lesson `json:"lecturer_lesson"`
	URL      string          `json:"url"`
}

var publicSubgroupSuffix = regexp.MustCompile(`/([0-9]{1,2})$`)

func subgroupLessons(week schedule.Week, number int) ([]schedule.Lesson, bool) {
	if number == 0 || !slices.ContainsFunc(week.Lessons, func(lesson schedule.Lesson) bool { return len(lesson.Subgroups) > 0 }) {
		return week.Lessons, true
	}
	id := 0
	for _, subgroup := range week.Subgroups {
		if match := publicSubgroupSuffix.FindStringSubmatch(subgroup.Label); match != nil {
			n, _ := strconv.Atoi(match[1])
			if n != number {
				continue
			}
			if id != 0 {
				return nil, false
			}
			id = subgroup.ID
		}
	}
	if id == 0 {
		return nil, false
	}
	lessons := []schedule.Lesson{}
	for _, lesson := range week.Lessons {
		if len(lesson.Subgroups) == 0 || slices.Contains(lesson.Subgroups, id) {
			lessons = append(lessons, lesson)
		}
	}
	return lessons, true
}

func relation(group, lecturer schedule.Lesson) string {
	if group.ID == "" || lecturer.ID == "" {
		return "IDENTITY_UNCONFIRMED"
	}
	if group.ID != lecturer.ID {
		return "DISTINCT_LESSONS"
	}
	// Match the calendar's source identity and occurrence fields.
	if group.Date == lecturer.Date && group.Start == lecturer.Start && group.End == lecturer.End &&
		group.Subject == lecturer.Subject && group.Kind == lecturer.Kind &&
		group.Building == lecturer.Building && group.Room == lecturer.Room && group.Remote == lecturer.Remote {
		return "SHARED_LESSON"
	}
	return "IDENTITY_UNCONFIRMED"
}

func classOverlaps(group, lecturer []schedule.Lesson, limit int) ([]lessonOverlap, bool) {
	byDay := make(map[string][]schedule.Lesson, 7)
	for _, lesson := range lecturer {
		byDay[lesson.Date] = append(byDay[lesson.Date], lesson)
	}
	result := []lessonOverlap{}
	truncated := false
outer:
	for _, a := range group {
		for _, b := range byDay[a.Date] {
			start, end := max(a.Start, b.Start), min(a.End, b.End)
			if start >= end {
				continue
			}
			if len(result) == limit {
				truncated = true
				break outer
			}
			result = append(result, lessonOverlap{
				Date: a.Date, Start: start, End: end, Relation: relation(a, b), Group: a, Lecturer: b,
			})
		}
	}
	slices.SortStableFunc(result, func(a, b lessonOverlap) int {
		if order := cmp.Compare(a.Date, b.Date); order != 0 {
			return order
		}
		return cmp.Compare(a.Start, b.Start)
	})
	return result, truncated
}
