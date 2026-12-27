package com.procure;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Component;

/** Thin helper over Spring JDBC so that the SQL stays visible where it is used. */
@Component
public class Db {
    private final JdbcClient jdbc;

    Db(JdbcClient jdbc) { this.jdbc = jdbc; }

    List<Map<String, Object>> list(String sql, Object... args) {
        return jdbc.sql(sql).params(args).query().listOfRows().stream().map(Db::clean).toList();
    }

    /** The first row, or 404. */
    Map<String, Object> one(String sql, Object... args) {
        List<Map<String, Object>> rows = list(sql, args);
        if (rows.isEmpty()) throw ApiException.notFound();
        return rows.get(0);
    }

    long count(String sql, Object... args) {
        return jdbc.sql(sql).params(args).query(Long.class).single();
    }

    int update(String sql, Object... args) { return jdbc.sql(sql).params(args).update(); }

    int insert(String sql, Object... args) {
        var keys = new GeneratedKeyHolder();
        jdbc.sql(sql).params(args).update(keys);
        return keys.getKey().intValue();
    }

    /** Dates become ISO text; DATETIME columns are UTC. */
    private static Map<String, Object> clean(Map<String, Object> row) {
        Map<String, Object> out = new LinkedHashMap<>();
        row.forEach((key, value) -> {
            if (value instanceof java.sql.Date d) value = d.toLocalDate().toString();
            else if (value instanceof Timestamp t) value = t.toLocalDateTime() + "Z";
            else if (value instanceof LocalDateTime t) value = t + "Z";
            out.put(key, value);
        });
        return out;
    }

    static int num(Map<String, Object> row, String key) { return ((Number) row.get(key)).intValue(); }
}
