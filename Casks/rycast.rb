cask "rycast" do
  version "0.0.1,184"
  sha256 "e1c0c8df0f2cbfec5fe3a217f81280e05ae5af2b2bfdfc0b871ba66798ffa509"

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
    Each build is signed ad hoc, so macOS asks again for Accessibility and Input Monitoring after an upgrade.
  EOS
end
