package com.warranty.system.service;

import com.warranty.system.config.BusinessTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

public final class RequestCodes {
    private static final DateTimeFormatter MONTH = DateTimeFormatter.ofPattern("yyyyMM", Locale.ROOT);

    private RequestCodes() {}

    public static String format(OffsetDateTime createdAt, long number) {
        String month = createdAt.atZoneSameInstant(BusinessTime.ZONE).format(MONTH);
        return String.format(Locale.ROOT, "REQ-%s-%04d", month, number);
    }
}
