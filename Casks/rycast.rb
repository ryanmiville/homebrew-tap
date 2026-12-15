cask "rycast" do
  version "0.0.1,210"
  sha256 "c8212c650b9e720ae3ba890127643fa6342901da4fa4ed17b5df3169ddbed043"

  url "https://github.com/ryanmiville/rycast/releases/download/v#{version.csv.first}-#{version.csv.second}/Rycast.zip"
  name "Rycast"
  desc "Fast keyboard launcher with JavaScript plugins"
  homepage "https://github.com/ryanmiville/rycast"

  livecheck do
    skip "Releases are published by Rycast's scripts/release.sh"
  end

  depends_on arch: :arm64
  depends_on macos: :ventura

  app "Rycast.app"
  binary "#{appdir}/Rycast.app/Contents/MacOS/rycast"

  postflight_steps do
    run "/usr/bin/xattr",
        args:           ["-dr", "com.apple.quarantine", "{{appdir}}/Rycast.app"],
        writable_paths: ["Rycast.app"],
        writable_base:  :appdir
  end

  uninstall quit: "app.rycast.Rycast"

  zap trash: "~/Library/Application Support/rycast"

  caveats <<~EOS
    Keep only this copy: a copy built with build-app.sh --install has the same bundle identifier.
    Until builds are signed with the Rycast certificate, macOS asks again for Accessibility and Input Monitoring after an upgrade.
  EOS
end
