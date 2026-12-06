import ExpoModulesCore
import Darwin
import Foundation

/**
 Reports the iPhone's CPU cores so the model gets one thread per fast core
 (src/threads.ts, #290). Every iPhone so far has 2 performance cores and up
 to 4 efficiency cores; more threads than fast cores slowed one tester's
 answer to about 6 minutes. hw.perflevel0 is the fastest core type, the same
 count llama.cpp reads on Apple devices.
 */
public class FredCoresModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FredCores")

    Function("info") { () -> [String: Any] in
      var performance: Int32 = 0
      var size = MemoryLayout<Int32>.size
      let ok = sysctlbyname("hw.perflevel0.physicalcpu", &performance, &size, nil, 0) == 0 && performance > 0
      return [
        "total": ProcessInfo.processInfo.activeProcessorCount,
        "performance": ok ? Int(performance) : NSNull(),
        "maxFreqsKHz": [Int](),
      ]
    }
  }
}
