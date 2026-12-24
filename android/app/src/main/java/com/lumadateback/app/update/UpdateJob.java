package com.lumadateback.app.update;

import android.annotation.SuppressLint;
import android.app.job.JobParameters;
import android.app.job.JobService;

/** Android starts it about once a day, when the phone has internet. The work itself is in {@link UpdateNotice}. */
@SuppressLint("SpecifyJobSchedulerIdRange") // its number is far from the ones WorkManager gives out, counting from 0
public final class UpdateJob extends JobService {
    @Override
    public boolean onStartJob(JobParameters params) {
        AppUpdater.background(() -> jobFinished(params, UpdateWatch.soon(UpdateNotice.check(getApplicationContext()))));
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true; // the internet went away in the middle: try again later
    }
}
