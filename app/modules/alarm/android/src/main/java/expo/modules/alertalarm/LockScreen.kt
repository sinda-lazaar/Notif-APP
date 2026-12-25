package expo.modules.alertalarm

import android.app.Activity
import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import android.os.SystemClock
import android.view.WindowManager
import java.lang.ref.WeakReference

/** Between asking to ring and the notification: up to 30 s with the developer test button. */
private const val GRACE_MS = 60_000L

internal object LockScreen {
  private var activity = WeakReference<Activity>(null)
  private var graceUntil = 0L

  /**
   * An alarm can start the app from closed. JavaScript is not running yet then,
   * so this looks for a ringing notification itself (only alarms use this category).
   */
  fun onActivityCreated(created: Activity) {
    activity = WeakReference(created)
    apply(created, isRinging(created))
  }

  /** The member can swipe the alarm away without stop() being called: close the lock screen again. */
  fun onActivityPaused(paused: Activity) {
    if (SystemClock.elapsedRealtime() > graceUntil && !isRinging(paused)) apply(paused, false)
  }

  fun setShowOver(show: Boolean) {
    graceUntil = if (show) SystemClock.elapsedRealtime() + GRACE_MS else 0L
    val current = activity.get() ?: return
    current.runOnUiThread { apply(current, show) }
  }

  private fun isRinging(context: Context): Boolean {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    return manager.activeNotifications.any { it.notification.category == Notification.CATEGORY_ALARM }
  }

  private fun apply(activity: Activity, show: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      activity.setShowWhenLocked(show)
      activity.setTurnScreenOn(show)
      return
    }
    @Suppress("DEPRECATION")
    val flags = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
    if (show) activity.window.addFlags(flags) else activity.window.clearFlags(flags)
  }
}
