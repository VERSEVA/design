// swift-tools-version: 6.0
import PackageDescription

let package = Package(
  name: "VersevaDesign",
  platforms: [
    .iOS(.v17),
    .macOS(.v14),
  ],
  products: [
    .library(
      name: "VersevaDesign",
      targets: ["VersevaDesign"]
    ),
  ],
  targets: [
    .target(
      name: "VersevaDesign",
      path: "swift/Sources/VersevaDesign",
      resources: [
        .copy("Resources"),
      ]
    ),
    .testTarget(
      name: "VersevaDesignTests",
      dependencies: ["VersevaDesign"],
      path: "swift/Tests/VersevaDesignTests"
    ),
  ],
  swiftLanguageModes: [.v6]
)
