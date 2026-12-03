"""이미지 창고 정리 스크립트
사용: python3 tools/prepare-images.py

img/pool/inbox/ 에 올라온 png·jpg·jpeg·webp 를
가로 1200px(이보다 작으면 그대로) webp(품질 80)로 바꿔 img/pool/pool-NNN.webp 로 저장하고,
tools/image-pool.json 에 항목을 추가한 뒤 원본은 지웁니다.

새 항목의 alt·tags 는 비어 있으니, 글 쓰는 작업이 이미지를 직접 보고 채워야 합니다.
"""
import json
import os
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INBOX = os.path.join(ROOT, 'img', 'pool', 'inbox')
POOL = os.path.join(ROOT, 'img', 'pool')
MANIFEST = os.path.join(ROOT, 'tools', 'image-pool.json')

pool = json.load(open(MANIFEST, encoding='utf-8'))
nums = [int(p['file'][5:8]) for p in pool if p['file'].startswith('pool-')]
n = max(nums, default=0)
added = []
for name in sorted(os.listdir(INBOX)):
    if not name.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
        continue
    src = os.path.join(INBOX, name)
    try:
        im = Image.open(src)
        im = im.convert('RGB')
    except Exception as e:  # 깨진 파일은 건너뜀
        print('건너뜀(열 수 없음):', name, e, file=sys.stderr)
        continue
    if im.width > 1200:
        im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
    n += 1
    out = f'pool-{n:03d}.webp'
    im.save(os.path.join(POOL, out), 'WEBP', quality=80, method=6)
    pool.append({'file': out, 'w': im.width, 'h': im.height, 'alt': '', 'tags': [], 'used': [], 'from': name})
    os.remove(src)
    added.append(out)

json.dump(pool, open(MANIFEST, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'새 이미지 {len(added)}장: {", ".join(added) if added else "없음"} · 창고 전체 {len(pool)}장')
