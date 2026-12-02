package httpapi

import (
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"marvin-campus/internal/schedule"
)

func (s *Server) resources(w http.ResponseWriter, r *http.Request) {
	kind := r.PathValue("kind")
	term := strings.TrimSpace(r.URL.Query().Get("term"))
	if !schedule.ResourceKind(kind) || utf8.RuneCountInString(term) < 2 || utf8.RuneCountInString(term) > 80 {
		fail(w, 400, "Выберите преподавателя или аудиторию и введите от 2 до 80 символов.")
		return
	}
	result, err := s.timetableService().Search(r.Context(), kind, term, "load")
	s.respond(w, result.Snapshot(), err)
}

func (s *Server) resourceWeek(w http.ResponseWriter, r *http.Request) {
	kind := r.PathValue("kind")
	id, err := strconv.Atoi(r.PathValue("id"))
	if !schedule.ResourceKind(kind) || err != nil || id <= 0 || id > 10000000 || strconv.Itoa(id) != r.PathValue("id") {
		fail(w, 400, "Некорректный преподаватель или аудитория.")
		return
	}
	start, err := time.ParseInLocation("2006-01-02", r.URL.Query().Get("week"), s.Location)
	if err != nil || !start.Equal(schedule.Monday(start)) {
		fail(w, 400, "Неделя должна начинаться с понедельника: YYYY-MM-DD.")
		return
	}
	now := s.Cache.Now().In(s.Location)
	if start.Before(schedule.Monday(now).AddDate(-2, 0, 0)) || start.After(schedule.Monday(now).AddDate(2, 0, 0)) {
		fail(w, 400, "Выберите неделю в пределах двух лет от сегодняшней даты.")
		return
	}
	result, err := s.timetableService().ScheduleWeek(r.Context(), kind, id, start.Format(time.DateOnly), "load")
	s.respond(w, result.Snapshot(), err)
}
