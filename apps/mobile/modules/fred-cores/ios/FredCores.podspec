Pod::Spec.new do |s|
  s.name           = 'FredCores'
  s.version        = '0.1.0'
  s.summary        = "Reports the iPhone's CPU cores for Fred's model thread count"
  s.description    = "Reads the total and performance core counts, so the model runs one thread per fast core."
  s.license        = 'MIT'
  s.author         = 'Fred'
  s.homepage       = 'https://github.com/r-magnus/fred'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/r-magnus/fred.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
