package httpapi

import (
	"crypto/sha256"
	"crypto/subtle"
	"net/http"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"marvin-campus/internal/timetable"
)

func (s *Server) timetableMCP() http.Handler {
	if s.TimetableMCPToken == "" {
		return http.NotFoundHandler()
	}
	token := sha256.Sum256([]byte(s.TimetableMCPToken))
	server := timetable.NewMCP(s.timetableService())
	transport := mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return server }, &mcp.StreamableHTTPOptions{
		Stateless:                    true,
		JSONResponse:                 true,
		MaxRequestBodyBytes:          16 << 10,
		PropagateRequestCancellation: true,
	})
	protected := http.NewCrossOriginProtection().Handler(transport)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		credentials := r.Header.Values("Authorization")
		if len(credentials) == 1 {
			scheme, provided, _ := strings.Cut(credentials[0], " ")
			hash := sha256.Sum256([]byte(provided))
			if strings.EqualFold(scheme, "Bearer") && subtle.ConstantTimeCompare(hash[:], token[:]) == 1 {
				protected.ServeHTTP(&mcpResponseWriter{ResponseWriter: w}, r)
				return
			}
		}
		w.Header().Set("WWW-Authenticate", `Bearer realm="Campus"`)
		http.Error(w, "Campus MCP requires an invitation token", http.StatusUnauthorized)
	})
}

type mcpResponseWriter struct {
	http.ResponseWriter
	wroteHeader bool
}

func (w *mcpResponseWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }

func (w *mcpResponseWriter) WriteHeader(status int) {
	w.preventStorage()
	w.ResponseWriter.WriteHeader(status)
}

func (w *mcpResponseWriter) Write(body []byte) (int, error) {
	w.preventStorage()
	return w.ResponseWriter.Write(body)
}

func (w *mcpResponseWriter) preventStorage() {
	if !w.wroteHeader {
		// Streamable HTTP sets its own cache policy before writing the response.
		w.Header().Set("Cache-Control", "no-store, no-transform")
		w.wroteHeader = true
	}
}
