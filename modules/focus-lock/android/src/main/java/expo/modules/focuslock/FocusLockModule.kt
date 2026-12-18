package expo.modules.focuslock

import android.app.ActivityManager
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.telecom.TelecomManager
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FocusLockModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("No context")

  private fun dpm() = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager

  private fun isOwner(): Boolean = try {
    dpm().isDeviceOwnerApp(context.packageName)
  } catch (e: Exception) {
    false
  }

  override fun definition() = ModuleDefinition {
    Name("FocusLock")

    AsyncFunction("start") {
      val activity = appContext.currentActivity ?: return@AsyncFunction false
      if (isOwner()) {
        val admin = ComponentName(context, ShioriAdminReceiver::class.java)
        val allowed = mutableListOf(context.packageName)
        // Keep phone calls working during a session.
        try {
          val telecom = context.getSystemService(Context.TELECOM_SERVICE) as TelecomManager
          telecom.defaultDialerPackage?.let { allowed.add(it) }
        } catch (_: Exception) {}
        dpm().setLockTaskPackages(admin, allowed.toTypedArray())
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
          dpm().setLockTaskFeatures(
            admin,
            DevicePolicyManager.LOCK_TASK_FEATURE_SYSTEM_INFO or DevicePolicyManager.LOCK_TASK_FEATURE_KEYGUARD
          )
        }
      }
      activity.startLockTask()
      true
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("stop") {
      val activity = appContext.currentActivity ?: return@AsyncFunction false
      try {
        activity.stopLockTask()
      } catch (_: Exception) {}
      true
    }.runOnQueue(Queues.MAIN)

    Function("isLocked") {
      val am = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      am.lockTaskModeState != ActivityManager.LOCK_TASK_MODE_NONE
    }

    Function("isDeviceOwner") {
      isOwner()
    }

    Function("openHomeSettings") {
      val intent = Intent(Settings.ACTION_HOME_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }
  }
}
