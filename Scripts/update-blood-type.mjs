import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Points Casks/blood-type.rb at the newest Blood Type release, after checking that the release, its
// release.json and the zip all describe the same build. There is no workflow here: Blood Type's
// manual-only Release workflow publishes the release, then this is run and the cask pushed by hand.

const repository = "ryanmiville/bloodtype";
const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "blood-type-tap"
};
if (process.env.GH_TOKEN) headers.Authorization = "Bearer " + process.env.GH_TOKEN;
const releaseResponse = await fetch("https://api.github.com/repos/" + repository + "/releases?per_page=100", { headers });
if (!releaseResponse.ok) throw new Error("Release API returned " + releaseResponse.status);
const releases = await releaseResponse.json();
const release = releases.find((entry) => !entry.draft && !entry.prerelease &&
  entry.name?.startsWith("Blood Type ") &&
  /^v[0-9]+[.][0-9]+[.][0-9]+-[0-9]+$/.test(entry.tag_name));
if (!release) {
  console.log("No Blood Type release yet");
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
if (metadata.tag !== release.tag_name || metadata.tag !== "v" + version + "-" + build ||
    metadata.source !== release.target_commitish) {
  throw new Error("Release and manifest do not identify the same build");
}
const destination = "Casks/blood-type.rb";
const cask = [
  'cask "blood-type" do',
  '  version ' + JSON.stringify(metadata.version),
  '  sha256 ' + JSON.stringify(metadata.sha256),
  "",
  '  url "https://github.com/ryanmiville/bloodtype/releases/download/v#{version.csv.first}-#{version.csv.second}/Blood-Type.zip"',
  '  name "Blood Type"',
  '  desc "Fast keyboard launcher with JavaScript plugins"',
  '  homepage "https://github.com/ryanmiville/bloodtype"',
  "",
  '  livecheck do',
  '    skip "Releases are published by Blood Type\'s scripts/release.sh"',
  '  end',
  "",
  '  depends_on arch: :arm64',
  '  depends_on macos: :sequoia',
  "",
  '  app "Blood Type.app"',
  '  binary "#{appdir}/Blood Type.app/Contents/MacOS/bloodtype"',
  "",
  '  postflight_steps do',
  '    run "/usr/bin/xattr",',
  '        args:           ["-dr", "com.apple.quarantine", "{{appdir}}/Blood Type.app"],',
  '        writable_paths: ["Blood Type.app"],',
  '        writable_base:  :appdir',
  '  end',
  "",
  '  uninstall quit: "app.bloodtype.BloodType"',
  "",
  '  zap trash: [',
  '    "~/Library/Application Support/Blood Type",',
  '    "~/Library/Caches/Blood Type",',
  '  ]',
  "",
  '  caveats <<~EOS',
  '    Keep only this copy: one built with build-app.sh --install has the same bundle identifier.',
  '    Builds are signed ad hoc, so after an upgrade macOS needs Accessibility and Input Monitoring granted again.',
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
  console.log("Blood Type is already current");
  process.exit(0);
}
const scratch = await mkdtemp(join(tmpdir(), "blood-type-cask-"));
try {
  const archive = join(scratch, "Blood-Type.zip");
  execFileSync("curl", ["--fail", "--location", "--retry", "3", "--output", archive, baseURL + "Blood-Type.zip"], {
    stdio: "inherit"
  });
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(archive)) hash.update(chunk);
  if (hash.digest("hex") !== metadata.sha256) throw new Error("Release archive checksum does not match manifest");
  await mkdir("Casks", { recursive: true });
  await writeFile(destination, cask);
  console.log("Updated Blood Type to " + metadata.version);
} finally {
  await rm(scratch, { recursive: true });
}
