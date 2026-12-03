package com.warranty.system.service;

import java.util.Locale;

final class LiteralSearch {
    private LiteralSearch() {}

    static String contains(String value) {
        String literal = value.trim().toLowerCase(Locale.ROOT)
                .replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return "%" + literal + "%";
    }
}
