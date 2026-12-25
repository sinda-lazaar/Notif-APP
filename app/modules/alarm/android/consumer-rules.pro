# Notifee brings old WorkManager 2.8 and Room 2.5. Their own rules keep these classes but not the
# constructors, which are called by reflection: without this the release app crashes when it opens.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * extends androidx.work.InputMerger { <init>(); }
