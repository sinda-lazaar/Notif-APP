package expo.modules.alertalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The two things Notifee cannot do for the urgent alarm. */
class AlertAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("AlertAlarm")

    // Notifee gives every channel notification sound, which a silent phone mutes.
    // Alarm sound follows the alarm volume instead. Android keeps the sound of an
    // existing channel for ever: to change it, use a new channel id.
    AsyncFunction("createAlarmChannel") { id: String, name: String, description: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@AsyncFunction
      val sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
        ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
      val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
      val channel = NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH)
      channel.description = description
      channel.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      channel.setSound(sound, attributes)
      channel.enableVibration(true)
      channel.vibrationPattern = longArrayOf(500, 1000, 500, 1000)
      channel.setBypassDnd(true)
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      manager.createNotificationChannel(channel)
    }

    // Only while an alert rings: otherwise the whole app could be used on a locked phone.
    AsyncFunction("setShowOverLockScreen") { show: Boolean ->
      LockScreen.setShowOver(show)
    }
  }
}
