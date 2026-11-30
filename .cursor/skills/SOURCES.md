# Vendored design skills

| Skill | Upstream | Commit | License |
|---|---|---|---|
| `frontend-design` | https://github.com/anthropics/skills/tree/main/skills/frontend-design | `e4bb5d960d87126ff3b3a8af1a104b7db67560ba` | `frontend-design/LICENSE.txt` |
| `web-design-guidelines` | https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines | `5a37a6329fbad3666c3207392a6a7c0110e92efb` | Vercel Labs agent-skills repo |
| `ui-ux-pro-max` | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | `6ec2bb58334ca3014573c4cbd4834ee3a40afd9d` | MIT, `ui-ux-pro-max/LICENSE` |
| `animate`, `animation-performance`, `animation-vocabulary`, `review-animations`, `improve-animations`, `find-animation-opportunities` | https://github.com/emilkowalski/skills | installed via `npx skills add emilkowalski/skills` (see `skills-lock.json`) | See upstream repo |
| `seo-audit`, `ai-seo`, `content-strategy`, `schema` | https://github.com/coreyhaines31/marketingskills | installed via `npx skills add` (see `skills-lock.json`) | See upstream repo |
| `seo` | https://github.com/addyosmani/web-quality-skills | installed via `npx skills add` (see `skills-lock.json`) | See upstream repo |

Local changes:

- `ui-ux-pro-max/SKILL.md`: script paths changed from `${CLAUDE_PLUGIN_ROOT}/.claude/skills/ui-ux-pro-max` to `.cursor/skills/ui-ux-pro-max`, so commands run from the repo root.
- `ui-ux-pro-max/scripts/tests/` was not copied.

To update a skill, re-copy it from upstream and re-apply the changes above.
