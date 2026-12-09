package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"marvin-campus/internal/cache"
)

func TestTimetableMCPAccess(t *testing.T) {
	const call = `{"jsonrpc":"2.0","id":1,"method":"tools/list"}`
	for _, tt := range []struct {
		token, auth, origin string
		status              int
	}{
		{status: http.StatusNotFound},
		{token: "test-invitation", status: http.StatusUnauthorized},
		{token: "test-invitation", auth: "Bearer wrong", status: http.StatusUnauthorized},
		{token: "test-invitation", auth: "Bearer test-invitation", origin: "https://another.example", status: http.StatusForbidden},
	} {
		handler := (&Server{TimetableMCPToken: tt.token}).Handler()
		request := mcpRequest(call, tt.auth)
		if tt.origin != "" {
			request.Header.Set("Origin", tt.origin)
		}
		response := httptest.NewRecorder()
		handler.ServeHTTP(response, request)
		if response.Code != tt.status {
			t.Fatalf("want HTTP %d, got %d: %s", tt.status, response.Code, response.Body)
		}
	}
}

func TestTimetableMCPReadsCachedSchedulesAndReturnsDayLinks(t *testing.T) {
	c, err := cache.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer c.Close()
	location := time.FixedZone("Omsk", 6*3600)
	now := time.Date(2026, 12, 2, 12, 0, 0, 0, location)
	c.Now = func() time.Time { return now }
	const lecture = `{"kind":"lecturer","id":7,"lessons":[{"id":"20","date":"2026-12-02","start":570,"end":660,"subject":"Example lecture","subgroups":[]}]}`
	for key, payload := range map[string]string{
		"v1:resource-search:lecturer:EXAMPLE":    `[{"kind":"lecturer","id":7,"label":"Example"}]`,
		"v1:resource-week:lecturer:7:2026-11-30": lecture,
		"v1:week:7:2026-11-30":                   `{"groupId":7,"subgroups":[{"id":42,"label":"ABC-101/2"}],"lessons":[{"id":"17","date":"2026-12-02","start":540,"end":630,"subject":"Example group lesson","subgroups":[42]}]}`,
	} {
		if _, err := c.Get(context.Background(), key, time.Hour, func(context.Context) ([]byte, error) {
			return []byte(payload), nil
		}); err != nil {
			t.Fatal(err)
		}
	}
	handler := (&Server{Cache: c, Location: location, TimetableMCPToken: "test-invitation"}).Handler()
	send := func(body string) json.RawMessage {
		t.Helper()
		rr := httptest.NewRecorder()
		handler.ServeHTTP(rr, mcpRequest(body, "Bearer test-invitation"))
		if rr.Code != 200 {
			t.Fatalf("MCP returned HTTP %d: %s", rr.Code, rr.Body)
		}
		if policy := rr.Result().Header.Get("Cache-Control"); !strings.Contains(policy, "no-store") {
			t.Fatalf("MCP response can be stored: %s", policy)
		}
		var reply struct {
			Result json.RawMessage
			Error  json.RawMessage
		}
		if err := json.Unmarshal(rr.Body.Bytes(), &reply); err != nil || len(reply.Error) != 0 || reply.Result == nil {
			t.Fatalf("invalid MCP response: %s", rr.Body)
		}
		return reply.Result
	}
	call := func(tool, arguments string) json.RawMessage {
		t.Helper()
		raw := send(`{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"` + tool + `","arguments":` + arguments + `}}`)
		var result struct {
			StructuredContent json.RawMessage
			IsError           bool
		}
		if err := json.Unmarshal(raw, &result); err != nil || result.IsError || result.StructuredContent == nil {
			t.Fatalf("tool %s failed: %s", tool, raw)
		}
		return result.StructuredContent
	}
	initialized := send(`{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"fixture","version":"1"}}}`)
	if !strings.Contains(string(initialized), `"campus-timetable"`) {
		t.Fatalf("legacy initialize did not identify Campus: %s", initialized)
	}
	list := send(`{"jsonrpc":"2.0","id":1,"method":"tools/list"}`)
	if strings.Count(string(list), `"readOnlyHint":true`) != 3 {
		t.Fatalf("expected three read-only tools: %s", list)
	}
	search := call("search_schedules", `{"kind":"lecturer","term":"Example"}`)
	if !strings.Contains(string(search), `"id":7`) {
		t.Fatalf("lecturer search missed the website's cached result: %s", search)
	}
	week := call("get_schedule_week", `{"kind":"lecturer","id":7}`)
	if !strings.Contains(string(week), `"week":"2026-11-30"`) || !strings.Contains(string(week), lecture) {
		t.Fatalf("wrong default week or resource snapshot: %s", week)
	}
	var comparison struct {
		State    string
		Overlaps []struct {
			Date, Relation, URL string
			Start, End          int
		}
	}
	if err := json.Unmarshal(call("compare_lesson_overlaps", `{"group_id":7,"lecturer_id":7,"subgroup_number":2}`), &comparison); err != nil {
		t.Fatal(err)
	}
	if comparison.State != "READY" || len(comparison.Overlaps) != 1 {
		t.Fatalf("unexpected overlaps: %+v", comparison)
	}
	got := comparison.Overlaps[0]
	if got.Date != "2026-12-02" || got.Start != 570 || got.End != 630 || got.Relation != "DISTINCT_LESSONS" {
		t.Fatalf("wrong overlap: %+v", got)
	}
	link, err := url.Parse(got.URL)
	if err != nil || link.Path != "/compare" || link.Query().Get("d") != got.Date || len(link.Query()["s"]) != 2 || !strings.Contains(link.Query()["s"][0], `"subgroupNumber":2`) {
		t.Fatalf("wrong comparison link: %s", got.URL)
	}
	partial := call("compare_lesson_overlaps", `{"group_id":7,"lecturer_id":8}`)
	if !strings.Contains(string(partial), `"state":"NOT_CACHED"`) || !strings.Contains(string(partial), `"overlaps":null`) {
		t.Fatalf("missing week looked complete: %s", partial)
	}
	now = now.Add(26 * time.Hour)
	expired := call("get_schedule_week", `{"kind":"lecturer","id":7}`)
	if !strings.Contains(string(expired), `"state":"EXPIRED"`) || strings.Contains(string(expired), `"lessons"`) {
		t.Fatalf("expired week exposed lesson content: %s", expired)
	}
}

func mcpRequest(body, auth string) *http.Request {
	request := httptest.NewRequest("POST", "/mcp", strings.NewReader(body))
	request.Header.Set("Content-Type", "application/json")
	request.Header.Set("Accept", "application/json, text/event-stream")
	request.Header.Set("MCP-Protocol-Version", "2025-11-25")
	if auth != "" {
		request.Header.Set("Authorization", auth)
	}
	return request
}
