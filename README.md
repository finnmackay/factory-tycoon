# Factory Tycoon

A factory-building game: you run a small garment workshop in Thamel, Kathmandu. Orders arrive overnight, fabric is paid up front and the rest on delivery, days and nights pass, wages and rent fall due, and reputation unlocks bigger clients. Cash buys machines, staff, the plot next door and floors on top. The game saves itself on the device.

Web build with React, Three.js (react-three-fiber) and Vite, shipped to iOS with Capacitor. Bundle id `com.kazimanufacturing.tycoon`.

## Run

```bash
npm install
npm run dev        # in the browser
npm run ios        # build, sync into ios/, open Xcode
```

## Release to the App Store

The Release configuration signs manually with the "Factory Tycoon App Store" profile and the Apple Distribution certificate for team XDH76A9DX5, both created through the App Store Connect API. Bump `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in `ios/App/App.xcodeproj`, then:

```bash
npm run build && npx cap sync ios
xcodebuild -workspace ios/App/App.xcworkspace -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/App.xcarchive archive
xcodebuild -exportArchive -archivePath build/App.xcarchive -exportPath build/export \
  -exportOptionsPlist build/ExportOptions.plist
xcrun altool --upload-app -f build/export/App.ipa -t ios --apiKey <key id> --apiIssuer <issuer id>
```

`build/ExportOptions.plist` is checked in; the API key lives outside the repository.
