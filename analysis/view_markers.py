#!/usr/bin/env python3
"""Print all markers from an XDF file."""

import sys
import pyxdf

def main():
    if len(sys.argv) != 2:
        print(f"Usage: {sys.argv[0]} <file.xdf>")
        sys.exit(1)

    streams, _ = pyxdf.load_xdf(sys.argv[1])

    for stream in streams:
        info = stream["info"]
        stype = info["type"][0] if isinstance(info["type"], list) else info["type"]
        name = info["name"][0] if isinstance(info["name"], list) else info["name"]

        if stype.lower() in ("markers", "marker", "events", "strings"):
            fmt = info.get("channel_format", ["unknown"])
            fmt = fmt[0] if isinstance(fmt, list) else fmt
            print(f"Stream: {name} (type: {stype}, format: {fmt})")
            print(f"{'Timestamp':<20} Marker")
            print("-" * 60)
            for ts, sample in zip(stream["time_stamps"], stream["time_series"]):
                # sample may be a list/array of one element, or a nested array
                val = sample[0] if hasattr(sample, '__len__') else sample
                # If it's bytes, decode
                if isinstance(val, bytes):
                    val = val.decode("utf-8", errors="replace")
                print(f"{ts:<20.6f} {val}")
            print(f"\nTotal: {len(stream['time_stamps'])} markers\n")

if __name__ == "__main__":
    main()
