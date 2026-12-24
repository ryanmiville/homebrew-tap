cask "blood-type" do
  version "0.1.0,328"
  sha256 "4a56fc518a6e3f829fd43b69a0e5835e63c9b8750e2ed9e0bd60af1218a6855f"

  url "https://github.com/ryanmiville/bloodtype/releases/download/v#{version.csv.first}-#{version.csv.second}/Blood-Type.zip"
  name "Blood Type"
  desc "Fast keyboard launcher with JavaScript plugins"
  homepage "https://github.com/ryanmiville/bloodtype"

  livecheck do
    skip "Releases are published by Blood Type's scripts/release.sh"
  end

  depends_on arch: :arm64
  depends_on macos: :tahoe

  app "Blood Type.app"
  binary "#{appdir}/Blood Type.app/Contents/MacOS/bloodtype"

  postflight_steps do
    run "/usr/bin/xattr",
        args:           ["-dr", "com.apple.quarantine", "{{appdir}}/Blood Type.app"],
        writable_paths: ["Blood Type.app"],
        writable_base:  :appdir
  end

  uninstall quit: "app.bloodtype.BloodType"

  zap trash: [
    "~/Library/Application Support/Blood Type",
    "~/Library/Caches/Blood Type",
  ]

  caveats <<~EOS
    Keep only this copy: one built with build-app.sh --install has the same bundle identifier.
    Builds are signed ad hoc, so after an upgrade macOS needs Accessibility and Input Monitoring granted again.
  EOS
end
