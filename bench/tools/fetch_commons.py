#!/usr/bin/env python3
"""Fetch brand logos from Wikimedia Commons WITH their licence metadata.

A logo used in a video must carry a traceable source and licence, so this records
what the Commons file page declares (short licence name, artist, file page URL)
next to the downloaded bitmap. Downloads the PNG thumbnail, never the SVG, because
the renderer draws bitmaps through canvas Image().

usage: python3 tools/fetch_commons.py <outdir> "File:One.svg" "File:Two.svg" ...
writes <outdir>/logos.json
"""
import json
import os
import sys
import urllib.parse
import urllib.request

API = 'https://commons.wikimedia.org/w/api.php'
UA = 'reels-instinct-pipeline/1.0 (local video production; contact: owner)'


def api(params):
    q = urllib.parse.urlencode(params)
    req = urllib.request.Request(API + '?' + q, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.load(r)


def fetch(outdir, titles, width=900):
    meta = {}
    for t in titles:
        d = api({'action': 'query', 'format': 'json', 'titles': t, 'prop': 'imageinfo',
                 'iiprop': 'url|extmetadata|mime|size', 'iiurlwidth': str(width)})
        page = next(iter(d['query']['pages'].values()))
        if 'imageinfo' not in page:
            print(f'MISSING {t}')
            continue
        ii = page['imageinfo'][0]
        em = ii.get('extmetadata', {})
        get = lambda k: (em.get(k) or {}).get('value', '')
        url = ii.get('thumburl') or ii['url']
        name = t.replace('File:', '').replace(' ', '_')
        base, _ = os.path.splitext(name)
        dest = os.path.join(outdir, base + '.png')
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=60) as r, open(dest, 'wb') as f:
            f.write(r.read())
        meta[base] = {
            'title': t,
            'file_page': ii.get('descriptionurl', ''),
            'direct_url': url,
            'licence': get('LicenseShortName'),
            'licence_url': get('LicenseUrl'),
            'artist': get('Artist'),
            'credit': get('Credit'),
            'mime': ii.get('mime'),
            'bytes': os.path.getsize(dest),
        }
        print(f'{base}: {meta[base]["licence"]} <- {url}')
    json.dump(meta, open(os.path.join(outdir, 'logos.json'), 'w'), ensure_ascii=False, indent=1)
    return meta


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    fetch(out, sys.argv[2:])
