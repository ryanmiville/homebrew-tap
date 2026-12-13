import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Points Casks/rycast.rb at the newest Rycast release, after checking that the release, its
// release.json and the zip all describe the same build. Rycast's source repository is private, so
// its builds are published as releases of this tap (tags rycast-v<version>-<build>). There is no
// workflow: ryanmiville/rycast's scripts/release.sh builds on a Mac, publishes the release, runs
// this script and pushes the cask.

const repository = "ryanmiville/homebrew-tap";
const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "rycast-tap"
};
if (process.env.GH_TOKEN) headers.Authorization = "Bearer " + process.env.GH_TOKEN;
const releaseResponse = await fetch("https://api.github.com/repos/" + repository + "/releases?per_page=100", { headers });
if (!releaseResponse.ok) throw new Error("Release API returned " + releaseResponse.status);
const releases = await releaseResponse.json();
const release = releases.find((entry) => !entry.draft && !entry.prerelease &&
  /^rycast-v[0-9]+[.][0-9]+[.][0-9]+-[0-9]+$/.test(entry.tag_name));
if (!release) {
  console.log("No Rycast release yet");
  process.exit(0);
}
const baseURL = "https://github.com/" + repository + "/releases/download/" + release.tag_name + "/";
const manifestResponse = await fetch(baseURL + "release.json");
if (!manifestResponse.ok) throw new Error("Manifest download returned " + manifestResponse.status);
const metadata = await manifestResponse.json();
if (!/^[0-9]+[.][0-9]+[.][0-9]+,[0-9]+$/.test(metadata.version) ||
    !/^[a-f0-9]{64}$/.test(metadata.sha256) ||
    !/^[a-f0-9]{40}$/.test(metadata.source)) {
  throw new Error("Invalid release manifest");
}
const [version, build] = metadata.version.split(",");
if (metadata.tag !== release.tag_name || metadata.tag !== "rycast-v" + version + "-" + build) {
  throw new Error("Release and manifest do not identify the same build");
}
const destination = "Casks/rycast.rb";
const cask = [
  'cask "rycast" do',
  '  version ' + JSON.stringify(metadata.version),
  '  sha256 ' + JSON.stringify(metadata.sha256),
  "",
  '  url "https://github.com/ryanmiville/homebrew-tap/releases/download/rycast-v#{version.csv.first}-#{version.csv.second}/Rycast.zip"',
  '  name "Rycast"',
  '  desc "Fast keyboard launcher with JavaScript plugins"',
  '  homepage "https://github.com/ryanmiville/rycast"',
  "",
  '  livecheck do',
  '    skip "Releases are published by Rycast\'s scripts/release.sh"',
  '  end',
  "",
  '  depends_on arch: :arm64',
  '  depends_on macos: :ventura',
  "",
  '  app "Rycast.app"',
  '  binary "#{appdir}/Rycast.app/Contents/MacOS/rycast"',
  "",
  '  postflight_steps do',
  '    run "/usr/bin/xattr",',
  '        args:           ["-dr", "com.apple.quarantine", "{{appdir}}/Rycast.app"],',
  '        writable_paths: ["Rycast.app"],',
  '        writable_base:  :appdir',
  '  end',
  "",
  '  uninstall quit: "app.rycast.Rycast"',
  "",
  '  zap trash: "~/Library/Application Support/rycast"',
  "",
  '  caveats <<~EOS',
  '    Keep only this copy: a copy built with build-app.sh --install has the same bundle identifier.',
  '    Each build is signed ad hoc, so macOS asks again for Accessibility and Input Monitoring after an upgrade.',
  '  EOS',
  'end',
  ""
].join("\n");
let current;
try {
  current = await readFile(destination, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (current === cask) {
  console.log("Rycast is already current");
  process.exit(0);
}
const scratch = await mkdtemp(join(tmpdir(), "rycast-cask-"));
try {
  const archive = join(scratch, "Rycast.zip");
  execFileSync("curl", ["--fail", "--location", "--retry", "3", "--output", archive, baseURL + "Rycast.zip"], {
    stdio: "inherit"
  });
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(archive)) hash.update(chunk);
  if (hash.digest("hex") !== metadata.sha256) throw new Error("Release archive checksum does not match manifest");
  await mkdir("Casks", { recursive: true });
  await writeFile(destination, cask);
  console.log("Updated Rycast to " + metadata.version);
} finally {
  await rm(scratch, { recursive: true });
}
