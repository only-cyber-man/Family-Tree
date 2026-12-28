# A project with nothing but one UI test; it drives the installed app by its bundle id.
require "xcodeproj"
dir = File.expand_path(__dir__)
project = Xcodeproj::Project.new(File.join(dir, "Freeze.xcodeproj"))
target = project.new_target(:ui_test_bundle, "Freeze", :ios, "17.0", nil, :swift)
target.add_file_references([project.main_group.new_file("FreezeTests.swift"), project.main_group.new_file("Taps.m")])
target.build_configurations.each do |config|
  config.build_settings.merge!(
    "PRODUCT_BUNDLE_IDENTIFIER" => "test.freeze",
    "PRODUCT_NAME" => "Freeze",
    "SWIFT_VERSION" => "5.0",
    "SWIFT_OBJC_BRIDGING_HEADER" => File.join(dir, "Taps.h"),
    "CLANG_ENABLE_MODULES" => "YES",
    "CLANG_ENABLE_OBJC_ARC" => "YES",
    "GENERATE_INFOPLIST_FILE" => "YES",
    "CODE_SIGN_IDENTITY" => "-",
    "CODE_SIGNING_REQUIRED" => "NO",
    "CODE_SIGN_STYLE" => "Manual",
    "DEVELOPMENT_TEAM" => "",
    "TARGETED_DEVICE_FAMILY" => "1",
    "SUPPORTED_PLATFORMS" => "iphonesimulator iphoneos"
  )
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.add_test_target(target)
scheme.save_as(project.path, "Freeze")
puts "project ready"
