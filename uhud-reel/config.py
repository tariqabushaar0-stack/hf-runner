# قصص المعارك - template settings. Edit here, not in build.py.
W, H = 1080, 1920            # vertical 9:16
FPS = 30
FONT_TITLE = "fonts/NotoSansArabic-ExtraBold.ttf"; SIZE_TITLE = 86
FONT_SUB   = "fonts/NotoSansArabic-Bold.ttf";      SIZE_SUB   = 58
FONT_LINE  = "fonts/NotoSansArabic-Bold.ttf";      SIZE_LINE  = 44   # gold source line
FONT_DATE  = "fonts/NotoSansArabic-SemiBold.ttf";  SIZE_DATE  = 38
GOLD  = (232, 193, 108, 255)
WHITE = (255, 255, 255, 255)
# header (date, title, source line)
DATE_Y = 175; TITLE_Y = 245; LINE_GAP = 34
TITLE_STROKE = 1.4; LINE_STROKE = 1; DATE_STROKE = 2   # black outline, px
TOP_GRADIENT_H = 640; TOP_GRADIENT_ALPHA = 195
# timing: header visible HEADER_SHOW sec, then fades out over HEADER_FADE sec
HEADER_SHOW = 3.0; HEADER_FADE = 1.2
# subtitles: max 2 lines, transparent black gradient (no box), raised off the bottom
SUB_MAX_LINES = 2; SUB_LINE_GAP = 22; SUB_MARGIN = 100
SUB_BOTTOM_EDGE = 1585       # y of the text block's bottom edge (clear of Facebook UI)
BOTTOM_GRADIENT_START = 1150; BOTTOM_GRADIENT_ALPHA = 215
ACCENT_LINE_HALF = 90        # thin gold line above subtitle
# media
IMAGE_PATTERN = "images/scene-{:02d}.png"   # 1080x1920, one per scene
AUDIO_PATTERN = "audio/a{:02d}.wav"         # one narration file per scene
PAD_END = 0.9                # silence after narration, sec
ZOOM = 0.10                  # slow zoom-in over each scene
CRF = 18

SUB_BACK_ALPHA = 125; SUB_BACK_PAD_X = 34; SUB_BACK_PAD_TOP = 26; SUB_BACK_PAD_BOTTOM = 22; SUB_BACK_RADIUS = 28
