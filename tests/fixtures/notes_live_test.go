package httpapi_test

import (
	"github.com/dsh-teamwork/dsh-teamwork-platform/server/internal/testdb"
	"os"
	"os/exec"
	"testing"
	"time"
)

func TestPrivateNotesLive(t *testing.T) {
	testdb.Each(t, func(t *testing.T, d *testdb.DB) {
		e := start(t, d, options{})
		team, _, a, _, aid, _ := knowledgeTeam(t, e)
		base := "/api/teams/" + team + "/knowledge/my-notes"
		must(t, a.post(base, map[string]any{"action": "cloud_set", "enabled": true}), 200)
		must(t, a.post(base, map[string]string{"action": "create", "title": "北极星发布约定", "text": "北极星发布前执行 verify-ice-42。负责人是小蓝。"}), 200)
		versions := d.Client.KnowledgeVersion.Query().CountX(t.Context())
		token, _, err := e.server.MintComputerToken(t.Context(), aid, team, "cloud-1", time.Hour)
		if err != nil {
			t.Fatal(err)
		}
		cmd := exec.Command("node_modules/.bin/vitest", "run", "tests/skill-runtime.test.ts", "-t", "live notebook", "--maxWorkers=1", "--minWorkers=1", "--testTimeout=240000")
		cmd.Dir = os.Getenv("NOTES_PLUGIN_DIR")
		cmd.Env = append(os.Environ(), "NOTES_FIXTURE="+e.url+base, "NOTES_DESKTOP="+e.pluginFor(a).token, "NOTES_CLOUD="+token)
		cmd.Stdout = os.Stdout
		cmd.Stderr = os.Stderr
		if err := cmd.Run(); err != nil {
			t.Fatal(err)
		}
		// Only the confirmed correction and the new durable preference add versions.
		if added := d.Client.KnowledgeVersion.Query().CountX(t.Context()) - versions; added != 2 {
			t.Fatalf("expected exactly two new document versions, got %d", added)
		}
	})
}
