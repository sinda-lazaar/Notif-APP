package expo.modules.alertalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * T16: plays the phone's alarm sound on the ALARM audio stream, like the Clock app.
 * Tested on 2026-12-26 (S22 Ultra, Android 16): a channel with alarm sound stays
 * silent in mute mode, this player rings. One player for the whole app, shared by
 * the open app and the background push handler.
 */
object AlarmPlayer {
  private var player: MediaPlayer? = null

  private fun alarmSoundUri(context: Context): Uri? =
    RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)

  /** Starts the alarm sound in a loop. Returns false if the phone has no sound to play. */
  @Synchronized
  fun start(context: Context): Boolean {
    if (player?.isPlaying == true) return true
    stop()
    val uri = alarmSoundUri(context) ?: return false

    // An alarm volume of 0 would make the alarm silent: raise it to half.
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    if (audio.getStreamVolume(AudioManager.STREAM_ALARM) == 0) {
      audio.setStreamVolume(AudioManager.STREAM_ALARM, audio.getStreamMaxVolume(AudioManager.STREAM_ALARM) / 2, 0)
    }

    val mp = MediaPlayer()
    return try {
      mp.setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
      )
      mp.setWakeMode(context, PowerManager.PARTIAL_WAKE_LOCK)
      mp.setDataSource(context, uri)
      mp.isLooping = true
      mp.prepare()
      mp.start()
      player = mp
      true
    } catch (e: Exception) {
      mp.release()
      false
    }
  }

  @Synchronized
  fun stop() {
    player?.let {
      try {
        if (it.isPlaying) it.stop()
      } catch (e: IllegalStateException) {
      }
      it.release()
    }
    player = null
  }

  @Synchronized
  fun isPlaying(): Boolean = player?.isPlaying == true
}

/** The things Notifee cannot do for the urgent alarm. */
class AlertAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("AlertAlarm")

    // The urgent channel only vibrates: the sound comes from AlarmPlayer, so the
    // phone never plays two sounds at once. Android keeps the sound of an existing
    // channel for ever: to change it, use a new channel id.
    AsyncFunction("createAlarmChannel") { id: String, name: String, description: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@AsyncFunction
      val channel = NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH)
      channel.description = description
      channel.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      channel.setSound(null, null)
      channel.enableVibration(true)
      channel.vibrationPattern = longArrayOf(500, 1000, 500, 1000)
      channel.setBypassDnd(true)
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      manager.createNotificationChannel(channel)
    }

    // T16: the alarm sound on the alarm stream (rings in mute and vibrate mode).
    AsyncFunction<Boolean>("startSound") {
      AlarmPlayer.start(context.applicationContext)
    }

    AsyncFunction<Unit>("stopSound") {
      AlarmPlayer.stop()
    }

    AsyncFunction<Boolean>("isSoundPlaying") {
      AlarmPlayer.isPlaying()
    }

    // Only while an alert rings: otherwise the whole app could be used on a locked phone.
    AsyncFunction("setShowOverLockScreen") { show: Boolean ->
      LockScreen.setShowOver(show)
    }
  }
}
