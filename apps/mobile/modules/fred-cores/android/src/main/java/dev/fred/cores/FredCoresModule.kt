package dev.fred.cores

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * Reports the phone's CPU cores so the model gets one thread per fast core
 * (src/threads.ts, #290). Android has no "performance core" count, so each
 * core's top speed is read from the kernel; threads.ts decides which count as
 * fast. llama.rn then pins the threads to the fastest cores.
 */
class FredCoresModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FredCores")

    Function("info") {
      val total = Runtime.getRuntime().availableProcessors()
      val freqs = mutableListOf<Int>()
      // Cores can be offline (asleep) and missing from availableProcessors, so
      // the kernel's own core folders are walked; a core that can't be read is skipped.
      for (i in 0 until 32) {
        val dir = File("/sys/devices/system/cpu/cpu$i")
        if (!dir.exists()) break
        val f = File(dir, "cpufreq/cpuinfo_max_freq")
        try {
          f.readText().trim().toIntOrNull()?.let { if (it > 0) freqs.add(it) }
        } catch (_: Exception) {
        }
      }
      mapOf("total" to total, "performance" to null, "maxFreqsKHz" to freqs)
    }
  }
}
