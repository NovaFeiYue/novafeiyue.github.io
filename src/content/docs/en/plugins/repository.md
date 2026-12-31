---
title: Hosting a plugin repository
description: Generate a repository index and publish it to a static website, so users can install and update your plugins from the plugins page.
editUrl: https://github.com/NovaFeiYue/fyms-plugins/blob/main/docs/repository.md
---

A plugin repository consists of an index file, `index.json`, and the packages. You can host it anywhere that serves static files, such as GitHub Pages, object storage or your own website. Once a user adds the address of the index under **System → Plugins → Repositories**, your plugins appear under **Discover**, and the user is told about new versions.

## Generate the index

`fp` is the alias defined in [Your first plugin](../quickstart/#set-up-your-environment). Put the packages you want to publish in one directory and generate the index:

```bash
mkdir -p dist
fp pack plugins/my-danmaku -o dist
fp index dist -name "My plugins"
```

This creates `dist/index.json` and `dist/icons/`. Names, descriptions, icons and changelogs are read from the packages. Publish the whole `dist` directory. Users add the address of `index.json`.

- Keep packages of older versions. Users on an older FYMS get the newest version it can run.
- If the packages are stored somewhere else, add `-base https://files.example.com/plugins` to write full URLs to the index.
- When you generate the index again without `-name` or `-base`, the values in the existing index are kept. To go back to relative URLs, use `-base .`.

## Index format

```json
{
  "schema": 1,
  "name": "My plugins",
  "plugins": [
    {
      "id": "alex.danmaku",
      "name": "My danmaku",
      "description": "A one-line description",
      "author": "Alex",
      "icon": "icons/alex.danmaku-1.1.0.png",
      "provides": ["danmaku"],
      "versions": [
        {
          "version": "1.1.0",
          "host": ">=1.0",
          "size": 8123,
          "urls": ["alex.danmaku-1.1.0.fyp"],
          "sha256": "64 lowercase hex digits",
          "changelog": "- Fixed search"
        }
      ]
    }
  ]
}
```

| Field | Description |
| --- | --- |
| `icon` | Optional. Icon shown before the plugin is installed. It must be on the same site as the index and meet the same requirements as the [icon in the package](../api/#icon). The FYMS server downloads and stores it, so users’ browsers never contact your repository |
| `provides` | Optional. Extension points the plugin uses, for grouping |
| `replacedBy` | Optional. `id` of the plugin that replaces this one, taken from the manifest. When the new plugin can be installed, the old one no longer appears under **Discover**. Works only within one repository |
| `host` | Same as `engines.host` in the manifest. FYMS offers only the newest version it can run |
| `urls` | Download addresses, tried in order, up to 5. They can be relative to the index or full URLs on another site. If the index is on the public internet, they can’t point to local addresses |
| `sha256` | Optional checksum for the download. FYMS still checks the plugin ID, version and package contents if omitted. It tries the next address if the script or manifest is corrupt |
| `changelog` | Changes shown with the update |
| `i18n` | Since 1.8, optional translated `name` and `description` fields from the manifest |
| `changelogI18n` | Translated version notes, keyed by locale. `fp index` reads `CHANGELOG.<locale>.md` |

| Limit | Maximum |
| --- | --- |
| Index file | 2 MB |
| One package | 5 MB, and it must download within 30 seconds |
| All icons in a repository | 8 MB. The rest show the default icon |

If a plugin or version has invalid data, only that entry is skipped.

## How users get updates

- FYMS reads the index every 6 hours. Administrators can also check by hand.
- Blank and duplicate URLs don’t count toward the mirror limit. If all entries in a nonempty index are invalid, FYMS keeps the last list. To remove all plugins, set `"plugins": []`.
- By default, FYMS only tells users about a new version and lets them decide. They can turn on automatic updates for each plugin. Versions that need more permissions or add a required setting still need approval.
- If a plugin crashes repeatedly within 10 minutes of an automatic update, FYMS goes back to the previous version and doesn’t install that version automatically again. After fixing the problem, publish a higher version number. Don’t replace a package you’ve already published.
- If the repository can’t be reached, installed plugins keep working.
- If several repositories have a plugin with the same `id`, users are told only about new versions from the repository they installed it from. Switching sources needs approval and removes secrets and signed-in accounts, so nobody can impersonate your plugin by reusing its `id`.

## Publish automatically with GitHub Pages

[NovaFeiYue/fyms-plugins](https://github.com/NovaFeiYue/fyms-plugins) uses GitHub Actions to check pull requests. After a merge, it packages new versions, updates the index and publishes everything to GitHub Pages. To set up the same:

1. Create a public repository on GitHub and copy the `.github` directory from fyms-plugins.
2. Change the repository name in `.github/config.sh`. Users see it in their list of repositories.
3. Put your plugins in `plugins/`, one subdirectory each.
4. Go to Settings → Pages in the repository and set Source to GitHub Actions. Do this before your first push. Otherwise, the first deployment fails and you need to run the workflow again.
5. Push to `main`. When it’s published, users add `https://<username>.github.io/<repository>/index.json`.

The workflow creates the packages and the index and commits them to `packages/`. Don’t create or edit them by hand. If `main` is protected, allow GitHub Actions to push to it.

Before you push, run `bash .github/plugins.sh check` on your computer. It needs Docker.
