# A project with nothing but one UI test; it drives the installed app by its bundle id.
require "xcodeproj"
dir = File.expand_path(__dir__)
project = Xcodeproj::Project.new(File.join(dir, "Shots.xcodeproj"))
target = project.new_target(:ui_test_bundle, "Shots", :ios, "17.0", nil, :swift)
target.add_file_references([project.main_group.new_file("Shots.swift")])
target.build_configurations.each do |config|
  config.build_settings.merge!(
    "PRODUCT_BUNDLE_IDENTIFIER" => "test.shots",
    "PRODUCT_NAME" => "Shots",
    "SWIFT_VERSION" => "5.0",
    "GENERATE_INFOPLIST_FILE" => "YES",
    "CODE_SIGN_IDENTITY" => "-",
    "CODE_SIGNING_REQUIRED" => "NO",
    "CODE_SIGN_STYLE" => "Manual",
    "DEVELOPMENT_TEAM" => "",
    "TARGETED_DEVICE_FAMILY" => "1,2",
    "SUPPORTED_PLATFORMS" => "iphonesimulator iphoneos"
  )
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.add_test_target(target)
scheme.save_as(project.path, "Shots")
