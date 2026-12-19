import org.gradle.api.publish.maven.MavenPublication
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
  id("com.android.library") version "8.7.2"
  id("org.jetbrains.kotlin.android") version "2.0.21"
  id("org.jetbrains.kotlin.plugin.compose") version "2.0.21"
  `maven-publish`
}

group = "com.verseva"
version = "3.4.0"

android {
  namespace = "com.verseva.design"
  compileSdk = 35

  defaultConfig {
    minSdk = 26
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  buildFeatures {
    compose = true
    buildConfig = false
  }

  testOptions {
    unitTests {
      isReturnDefaultValues = true
    }
  }

  publishing {
    singleVariant("release") {
      withSourcesJar()
    }
  }
}

kotlin {
  compilerOptions {
    jvmTarget.set(JvmTarget.JVM_17)
  }
}

dependencies {
  val composeBom = platform("androidx.compose:compose-bom:2024.10.01")
  api(composeBom)

  api("androidx.compose.ui:ui")
  api("androidx.compose.foundation:foundation")
  api("androidx.compose.animation:animation")
  api("androidx.compose.runtime:runtime")

  testImplementation("junit:junit:4.13.2")
}

afterEvaluate {
  publishing {
    publications {
      register<MavenPublication>("release") {
        groupId = "com.verseva"
        artifactId = "design"
        version = "3.4.0"

        from(components["release"])

        pom {
          name.set("VERSEVA Design")
          description.set("VERSEVA Spatial Glass design tokens, surfaces, haptics, and tactile Jetpack Compose primitives.")
          url.set("https://design.verseva.com")
          licenses {
            license {
              name.set("MIT License")
              url.set("https://opensource.org/licenses/MIT")
            }
          }
          scm {
            url.set("https://github.com/VERSEVA/design")
            connection.set("scm:git:git://github.com/VERSEVA/design.git")
            developerConnection.set("scm:git:ssh://git@github.com/VERSEVA/design.git")
          }
        }
      }
    }
  }
}
