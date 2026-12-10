cask "mic-switcher" do
  version "1.0.0,3"
  sha256 "086a7518489898fe745fbc5b7a0107a7ffc21793bd7261151b173e546e44f0fd"

  url "https://github.com/ryanmiville/mic-switcher/releases/download/v#{version.csv.first}-#{version.csv.second}/MicSwitcher.zip"
  name "Mic Switcher"
  desc "Keeps the input set to the highest-priority connected microphone"
  homepage "https://github.com/ryanmiville/mic-switcher"

  livecheck do
    skip "Releases are picked up by the tap workflow"
  end

  depends_on arch: :arm64
  depends_on macos: :ventura

  app "MicSwitcher.app"

  postflight_steps do
    run "/usr/bin/xattr",
        args:           ["-dr", "com.apple.quarantine", "{{appdir}}/MicSwitcher.app"],
        writable_paths: ["MicSwitcher.app"],
        writable_base:  :appdir
  end

  uninstall quit: "local.micswitcher"

  zap trash: "~/Library/Preferences/local.micswitcher.plist"

  caveats <<~EOS
    Keep only this copy: a copy built with scripts/install has the same bundle identifier.
  EOS
end
