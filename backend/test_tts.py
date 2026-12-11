import time
from vieneu import Vieneu

TEXT = (
    "Xin chào các bạn! Hôm nay chúng ta sẽ cùng tìm hiểu cách tạo video tự động "
    "bằng trí tuệ nhân tạo. Mọi thứ đều chạy trên máy tính của bạn, nhanh chóng và miễn phí."
)

t0 = time.time()
tts = Vieneu()
print(f"Load model: {time.time() - t0:.1f}s")

print("Preset voices:")
for label, voice_id in tts.list_preset_voices():
    print(f"  - {label} ({voice_id})")

for voice in ["Hải Đăng", "Mai Anh"]:
    t0 = time.time()
    audio = tts.infer(TEXT, voice=voice)
    elapsed = time.time() - t0
    out = f"output/test_{voice.replace(' ', '_')}.wav"
    tts.save(audio, out)
    duration = len(audio) / 48000
    print(f"{voice}: {duration:.1f}s audio in {elapsed:.1f}s (RTF {elapsed / duration:.2f}) -> {out}")
