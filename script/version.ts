#!/usr/bin/env bun

import { Script } from "@opencode-ai/script"
import { $ } from "bun"

const ghEnv = {
  ...process.env,
  GH_TOKEN: process.env.GH_TOKEN || "",
}

const output = [`version=${Script.version}`]
const sha = process.env.GITHUB_SHA ?? (await $`git rev-parse HEAD`.text()).trim()

if (!Script.preview) {
  // For fork releases, use simple release notes instead of generating a changelog.
  const body = `Release v${Script.version}\n\nFirst release of revtopai CLI.`
  const dir = process.env.RUNNER_TEMP ?? "/tmp"
  const notesFile = `${dir}/revtopai-release-notes.txt`
  await Bun.write(notesFile, body)
  await $`gh release create v${Script.version} -d --target ${sha} --title "v${Script.version}" --notes-file ${notesFile}`.env(
    ghEnv,
  )
  const release = await $`gh release view v${Script.version} --json tagName,databaseId`.env(ghEnv).json()
  output.push(`release=${release.databaseId}`)
  output.push(`tag=${release.tagName}`)
} else if (Script.channel === "beta") {
  await $`gh release create v${Script.version} -d --title "v${Script.version}" --repo ${process.env.GH_REPO}`.env(ghEnv)
  const release = await $`gh release view v${Script.version} --json tagName,databaseId --repo ${process.env.GH_REPO}`
    .env(ghEnv)
    .json()
  output.push(`release=${release.databaseId}`)
  output.push(`tag=${release.tagName}`)
}

output.push(`repo=${process.env.GH_REPO}`)

if (process.env.GITHUB_OUTPUT) {
  await Bun.write(process.env.GITHUB_OUTPUT, output.join("\n"))
}

process.exit(0)
