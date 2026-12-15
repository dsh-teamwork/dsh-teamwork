# Basic Usage

## Install

```bash
dsh plugin --profile web add github:dsh-teamwork/dsh-teamwork
```

## Configure

Edit `~/.dsh/profiles/web/cordis.patch.yml`:

```yaml
- id: dsh-teamwork
  name: '@dsh-teamwork/dsh-teamwork'
  config:
    apiEndpoint: https://www.dshteamwork.com   # the default; set your own server here
    autoSync: true
```

## Sign In

Open the DSH web UI, choose **Teamwork** in the left sidebar and sign in from the panel, or run `teamwork dsh login` in a shell on that computer.
