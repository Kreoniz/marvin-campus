package timetable

import (
	"slices"
	"testing"

	"marvin-campus/internal/schedule"
)

func TestClassOverlapsDistinguishIdentityAndExcludeTouchingLessons(t *testing.T) {
	first := schedule.Lesson{ID: "17", Date: "2026-12-02", Start: 540, End: 630, Subject: "Example", Remote: true}
	group := []schedule.Lesson{first}
	lecturer := []schedule.Lesson{
		first,
		{ID: "18", Date: first.Date, Start: 570, End: 660},
		{Date: first.Date, Start: 600, End: 690},
		{ID: first.ID, Date: first.Date, Start: 610, End: 630, Subject: "Conflicting metadata"},
		{ID: "19", Date: first.Date, Start: 630, End: 720},
		{ID: "20", Date: "2026-12-03", Start: 540, End: 630},
	}
	overlaps, truncated := classOverlaps(group, lecturer, 40)
	relations := []string{}
	for _, row := range overlaps {
		relations = append(relations, row.Relation)
	}
	if !slices.Equal(relations, []string{"SHARED_LESSON", "DISTINCT_LESSONS", "IDENTITY_UNCONFIRMED", "IDENTITY_UNCONFIRMED"}) || truncated {
		t.Fatalf("unexpected relations %v, truncated %v", relations, truncated)
	}
	if row := overlaps[1]; row.Start != 570 || row.End != 630 {
		t.Fatalf("want 570–630, got %d–%d", row.Start, row.End)
	}
	if limited, truncated := classOverlaps(group, lecturer, 2); len(limited) != 2 || !truncated {
		t.Fatalf("output cap did not report truncation: len %d, truncated %v", len(limited), truncated)
	}
}

func TestSubgroupLessonsKeepWholeGroupAndRequireUniquePublicNumber(t *testing.T) {
	week := schedule.Week{
		Subgroups: []schedule.Subgroup{{ID: 31, Label: "ABC-101/1"}, {ID: 42, Label: "ABC-101/2"}},
		Lessons:   []schedule.Lesson{{ID: "whole"}, {ID: "first", Subgroups: []int{31}}, {ID: "second", Subgroups: []int{42}}},
	}
	lessons, ok := subgroupLessons(week, 2)
	if !ok || len(lessons) != 2 || lessons[0].ID != "whole" || lessons[1].ID != "second" {
		t.Fatalf("wrong subgroup selection: %v, %v", lessons, ok)
	}
	week.Subgroups = append(week.Subgroups, schedule.Subgroup{ID: 43, Label: "ABC-101/2"})
	for _, number := range []int{2, 3} {
		if lessons, ok := subgroupLessons(week, number); ok || lessons != nil {
			t.Fatalf("unresolved subgroup %d produced comparison inputs", number)
		}
	}
	week.Lessons = week.Lessons[:1]
	if lessons, ok := subgroupLessons(week, 2); !ok || len(lessons) != 1 {
		t.Fatal("a week with only whole-group lessons remains usable")
	}
}
