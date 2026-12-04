package com.warranty.system.service;

import java.nio.ByteBuffer;
import java.util.HashSet;
import java.util.Set;

/** Checks for media data in supported containers without decoding codecs. */
final class VideoContent {
    private static final int SEGMENT = 0x18538067;
    private static final int TRACKS = 0x1654AE6B;
    private static final int CLUSTER = 0x1F43B675;
    private static final int TRACK_ENTRY = 0xAE;
    private static final int TRACK_TYPE = 0x83;
    private static final int TRACK_NUMBER = 0xD7;
    private static final int SIMPLE_BLOCK = 0xA3;
    private static final int BLOCK_GROUP = 0xA0;
    private static final int BLOCK = 0xA1;

    private VideoContent() {}

    static boolean hasVideoData(String type, byte[] content) {
        ByteBuffer bytes = ByteBuffer.wrap(content);
        return switch (type) {
            case "video/mp4" -> hasMp4Media(bytes);
            case "video/webm" -> hasWebmMedia(bytes);
            default -> false;
        };
    }

    private static boolean hasMp4Media(ByteBuffer bytes) {
        boolean videoTrack = false;
        boolean mediaData = false;
        for (int cursor = 0; cursor < bytes.limit();) {
            var box = mp4Box(bytes, cursor, bytes.limit());
            if (box == null) return false;
            if (box.id() == 0x6D6F6F76) videoTrack |= mp4HasVideoTrack(bytes, box); // moov
            if (box.id() == 0x6D646174 && box.start() < box.end()) mediaData = true; // mdat
            cursor = box.end();
        }
        return videoTrack && mediaData;
    }

    private static boolean mp4HasVideoTrack(ByteBuffer bytes, Element movie) {
        for (int cursor = movie.start(); cursor < movie.end();) {
            var track = mp4Box(bytes, cursor, movie.end());
            if (track == null) return false;
            if (track.id() == 0x7472616B) { // trak
                var media = findMp4Box(bytes, track, 0x6D646961); // mdia
                var handler = media == null ? null : findMp4Box(bytes, media, 0x68646C72); // hdlr
                if (handler != null && handler.end() - handler.start() >= 12
                        && bytes.getInt(handler.start() + 8) == 0x76696465) return true; // vide
            }
            cursor = track.end();
        }
        return false;
    }

    private static Element findMp4Box(ByteBuffer bytes, Element parent, int type) {
        for (int cursor = parent.start(); cursor < parent.end();) {
            var box = mp4Box(bytes, cursor, parent.end());
            if (box == null || box.id() == type) return box;
            cursor = box.end();
        }
        return null;
    }

    private static Element mp4Box(ByteBuffer bytes, int offset, int limit) {
        if (limit - offset < 8) return null;
        long size = Integer.toUnsignedLong(bytes.getInt(offset));
        int header = 8;
        if (size == 1) {
            header = 16;
            if (limit - offset < header) return null;
            size = bytes.getLong(offset + 8);
        } else if (size == 0) {
            size = limit - offset;
        }
        if (size < header || size > limit - offset) return null;
        return new Element(bytes.getInt(offset + 4), offset + header, offset + (int) size);
    }

    private static boolean hasWebmMedia(ByteBuffer bytes) {
        var root = new Element(0, 0, bytes.limit());
        var segment = findWebmElement(bytes, root, SEGMENT);
        var tracks = segment == null ? null : findWebmElement(bytes, segment, TRACKS);
        if (tracks == null) return false;
        var videoTracks = new HashSet<Long>();
        for (int cursor = tracks.start(); cursor < tracks.end();) {
            var entry = webmElement(bytes, cursor, tracks.end());
            if (entry == null) return false;
            if (entry.id() == TRACK_ENTRY) {
                var type = findWebmElement(bytes, entry, TRACK_TYPE);
                var number = findWebmElement(bytes, entry, TRACK_NUMBER);
                if (unsignedWebmValue(bytes, type) == 1) videoTracks.add(unsignedWebmValue(bytes, number));
            }
            cursor = entry.end();
        }
        videoTracks.remove(0L);
        if (videoTracks.isEmpty()) return false;
        for (int cursor = segment.start(); cursor < segment.end();) {
            var element = webmElement(bytes, cursor, segment.end());
            if (element == null) return false;
            if (element.id() == CLUSTER && hasWebmBlock(bytes, element, videoTracks)) return true;
            cursor = element.end();
        }
        return false;
    }

    private static boolean hasWebmBlock(ByteBuffer bytes, Element cluster, Set<Long> videoTracks) {
        for (int cursor = cluster.start(); cursor < cluster.end();) {
            var element = webmElement(bytes, cursor, cluster.end());
            if (element == null) return false;
            var block = switch (element.id()) {
                case SIMPLE_BLOCK -> element;
                case BLOCK_GROUP -> findWebmElement(bytes, element, BLOCK);
                default -> null;
            };
            if (block != null) {
                var track = vint(bytes, block.start(), block.end(), false);
                // A block needs a timestamp, flags and at least one byte of frame data.
                if (track != null && videoTracks.contains(track.value())
                        && block.end() - track.next() > 3) return true;
            }
            cursor = element.id() == CLUSTER ? element.start() : element.end();
        }
        return false;
    }

    private static Element findWebmElement(ByteBuffer bytes, Element parent, int id) {
        for (int cursor = parent.start(); cursor < parent.end();) {
            var child = webmElement(bytes, cursor, parent.end());
            if (child == null || child.id() == id) return child;
            cursor = child.end();
        }
        return null;
    }

    private static long unsignedWebmValue(ByteBuffer bytes, Element element) {
        if (element == null || element.end() - element.start() > Long.BYTES) return 0;
        long value = 0;
        for (int i = element.start(); i < element.end(); i++) value = (value << 8) | Byte.toUnsignedInt(bytes.get(i));
        return value;
    }

    private static Element webmElement(ByteBuffer bytes, int offset, int limit) {
        var id = vint(bytes, offset, limit, true);
        if (id == null) return null;
        var size = vint(bytes, id.next(), limit, false);
        if (size == null) return null;
        boolean unknown = size.value() == (1L << (7 * (size.next() - id.next()))) - 1;
        if (unknown && id.value() != SEGMENT && id.value() != CLUSTER) return null;
        if (!unknown && size.value() > limit - size.next()) return null;
        return new Element((int) id.value(), size.next(), unknown ? limit : size.next() + (int) size.value());
    }

    private static Vint vint(ByteBuffer bytes, int offset, int limit, boolean id) {
        if (offset >= limit) return null;
        int first = Byte.toUnsignedInt(bytes.get(offset));
        if (first == 0) return null;
        int length = Integer.numberOfLeadingZeros(first) - 23;
        if (length > limit - offset || (id && length > 4)) return null;
        long value = id ? first : first & (0xff >>> length);
        for (int i = 1; i < length; i++) value = (value << 8) | Byte.toUnsignedInt(bytes.get(offset + i));
        return new Vint(value, offset + length);
    }

    private record Element(int id, int start, int end) {}
    private record Vint(long value, int next) {}
}
