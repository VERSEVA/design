# VERSEVA Design for Kotlin + Jetpack Compose (`com.verseva:design`)

Native Android / Jetpack Compose port of `@verseva/design` (Spatial Glass 3.4, D12 Native Platform Boundary).

Zero Material 3 dependency: built directly on `androidx.compose.ui`, `androidx.compose.foundation`, `androidx.compose.animation`, and `androidx.compose.runtime` with generated ARGB tokens across all five shipped themes (`signature`, `cobalt`, `forest`, `slate`, `violet`) in dark (`#070809`) and Studio Snow light (`#F6F7F8`) modes.

## Requirements

- Android `minSdk = 26`, `compileSdk = 35`
- Kotlin `2.0.21` with `org.jetbrains.kotlin.plugin.compose`
- JDK 17 / Gradle `8.10.2` / AGP `8.7.2`
- Jetpack Compose BOM `2024.10.01`

## Installation

### Gradle (Maven Central / GitHub Packages)

Add the repository to `settings.gradle.kts`:

```kotlin
dependencyResolutionManagement {
  repositories {
    google()
    mavenCentral()
    // Optional: GitHub Packages mirror
    maven {
      url = uri("https://maven.pkg.github.com/VERSEVA/design")
      credentials {
        username = providers.gradleProperty("gpr.user").orNull ?: System.getenv("GITHUB_ACTOR")
        password = providers.gradleProperty("gpr.key").orNull ?: System.getenv("GITHUB_TOKEN")
      }
    }
  }
}
```

Add the dependency to your app `build.gradle.kts`:

```kotlin
dependencies {
  implementation("com.verseva:design:3.4.0")
}
```

### Local composite build (monorepo / development)

```kotlin
// settings.gradle.kts
includeBuild("../verseva-design/kotlin")
```

## Usage

### 1. Wrap your screen with `VersevaTheme`

```kotlin
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import com.verseva.design.LocalVersevaPalette
import com.verseva.design.VersevaActionButton
import com.verseva.design.VersevaBentoTile
import com.verseva.design.VersevaBrand
import com.verseva.design.VersevaFeedbackPill
import com.verseva.design.VersevaGlassWell
import com.verseva.design.VersevaHoldButton
import com.verseva.design.VersevaSpacing
import com.verseva.design.VersevaTactileIntensity
import com.verseva.design.VersevaTheme
import com.verseva.design.rememberVersevaFeedbackPill
import kotlinx.coroutines.delay

@Composable
fun SettingsScreen() {
  VersevaTheme(
    brand = VersevaBrand.Signature,
    tactile = VersevaTactileIntensity.Default,
  ) {
    val palette = LocalVersevaPalette.current
    val pill = rememberVersevaFeedbackPill()

    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(palette.bg)
        .padding(VersevaSpacing.s5),
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(VersevaSpacing.s4)) {
        VersevaBentoTile {
          Column(verticalArrangement = Arrangement.spacedBy(VersevaSpacing.s3)) {
            BasicText(
              text = "Workspace controls",
              style = TextStyle(color = palette.text1),
            )
            VersevaGlassWell(nested = true) {
              BasicText(
                text = "Nested optical well for dense forms and tables.",
                style = TextStyle(color = palette.text2),
              )
            }
            VersevaActionButton(
              label = "Save changes",
              onAction = {
                pill.pending("Saving...")
                delay(600)
                pill.success("Saved")
              },
            )
            VersevaHoldButton(
              label = "Hold to revoke key",
              onConfirm = { pill.success("Key revoked") },
            )
          }
        }
      }

      VersevaFeedbackPill(
        controller = pill,
        modifier = Modifier.align(Alignment.TopCenter),
      )
    }
  }
}
```

### 2. Concentric nested corners

Compute exact nested corner radii (Law 7) with `versevaConcentricRadiusDp`:

```kotlin
val innerRadius = versevaConcentricRadiusDp(
  outer = VersevaRadius.rBento,
  border = 1.dp,
  padding = VersevaSpacing.s2,
  natural = VersevaRadius.rSm,
)
```

### 3. Android tactile haptics

Trigger the six canonical patterns through `rememberVersevaHaptics()` (automatically suppressed when `LocalVersevaReducedMotion.current` is true):

```kotlin
val haptics = rememberVersevaHaptics()
haptics.trigger(VersevaHapticPattern.Tap)
haptics.trigger(VersevaHapticPattern.Success)
```

## Regenerating tokens

`Tokens.generated.kt` is emitted directly from `tokens.css` and `themes/*.css` via `bin/token-resolver.mjs`. Never hand-edit it:

```bash
node bin/emit-kotlin-tokens.mjs
node bin/emit-kotlin-tokens.mjs --check
```

## Testing & publishing

```bash
cd kotlin
gradle testDebugUnitTest
gradle publishToMavenLocal
```
