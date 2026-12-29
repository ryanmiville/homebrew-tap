# The Homebrew cask, `brew install --cask ryanmiville/tap/platelet`: scripts/publish.sh fills in
# the version and the checksum and puts it in the tap's Casks/.
cask "platelet" do
  version "0.1.0,209"
  sha256 "e991549a7f6396c73550316caa6efa6b1fb67a4ebc221669eadea8796e83169f"

  url "https://github.com/ryanmiville/platelet/releases/download/platelet-v#{version.csv.first}-#{version.csv.second}/platelet.zip"
  name "Platelet"
  desc "Quick Markdown notes in a floating window, with Vim keys"
  homepage "https://github.com/ryanmiville/platelet"

  livecheck do
    skip "Releases are published by Platelet's scripts/release.sh"
  end

  depends_on arch: :arm64
  depends_on macos: :sequoia

  app "Platelet.app"
  binary "#{appdir}/Platelet.app/Contents/MacOS/platelet"

  # The release certificate is self-signed and the app isn't notarized.
  postflight_steps do
    run "/usr/bin/xattr",
        args:           ["-dr", "com.apple.quarantine", "{{appdir}}/Platelet.app"],
        writable_paths: ["Platelet.app"],
        writable_base:  :appdir
  end

  uninstall quit: "app.platelet.Platelet"

  # No zap: ~/Library/Application Support/platelet holds the notes themselves.
end
