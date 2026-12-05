/** Korean for app/native/: part of the table in ../ko.ts, whose header has the glossary and the rules. */
export const ko: Record<string, string> = {
  "peak RSS {0}": "최고 RSS {0}",
  "Java heap {0} committed": "Java 힙 {0} 할당됨",
  "limit {0}": "한도 {0}",
  "thermal {0}": "발열 {0}",
  "nominal": "정상",
  "fair": "약간 높음",
  "serious": "높음",
  "critical": "위험",
  "Low Power Mode": "저전력 모드",
  "footprint": "점유",
  "resident": "상주",
  "native": "네이티브",

  // ---- Phone alarms, calendar and permissions ----
  "Keep Faceclaw open: background timer and alarm alerts are not available on iOS yet.":
    "Faceclaw를 열어 두세요. iOS에서는 아직 백그라운드 타이머와 알람 알림을 쓸 수 없습니다.",
  "Calendar Access": "캘린더 접근",
  "Allow calendar access in Settings to display your events on the glasses. On iOS 17 or later, choose Full Access.":
    "안경에 일정을 표시하려면 설정에서 캘린더 접근을 허용하세요. iOS 17 이상에서는 전체 접근을 선택하세요.",
  "Open Settings": "설정 열기",
  "Calendar Access Restricted": "캘린더 접근 제한됨",
  "Calendar access is restricted on this iPhone. Check Screen Time or device management settings.":
    "이 iPhone에서는 캘린더 접근이 제한되어 있습니다. 스크린 타임 또는 기기 관리 설정을 확인하세요.",
  "Android stopped sending notifications to Faceclaw. Turn Faceclaw's notification access off and on again in phone settings.":
    "Android가 Faceclaw에 알림 보내기를 멈췄습니다. 휴대폰 설정에서 Faceclaw의 알림 접근을 껐다가 다시 켜세요.",
  "The install stopped because Faceclaw left the foreground. Return to Faceclaw and try again.":
    "Faceclaw가 화면에서 벗어나 설치가 중단되었습니다. Faceclaw로 돌아와 다시 시도하세요.",

  // ---- Assistant model errors ----
  "Anthropic: invalid API key": "Anthropic: API 키가 올바르지 않습니다",
  "Anthropic: API key lacks permission": "Anthropic: API 키에 권한이 없습니다",
  "Anthropic: rate limited, try again shortly": "Anthropic: 요청 한도를 넘었습니다. 잠시 후 다시 시도하세요",
  "Anthropic: service overloaded, try again shortly": "Anthropic: 서비스가 과부하 상태입니다. 잠시 후 다시 시도하세요",
  "OpenAI: invalid API key": "OpenAI: API 키가 올바르지 않습니다",
  "OpenAI: API key lacks permission": "OpenAI: API 키에 권한이 없습니다",
  "OpenAI: rate limited, try again shortly": "OpenAI: 요청 한도를 넘었습니다. 잠시 후 다시 시도하세요",
  "OpenAI: service unavailable, try again shortly": "OpenAI: 서비스를 쓸 수 없습니다. 잠시 후 다시 시도하세요",
  "OpenAI-compatible: invalid API key": "OpenAI 호환: API 키가 올바르지 않습니다",
  "OpenAI-compatible: API key lacks permission": "OpenAI 호환: API 키에 권한이 없습니다",
  "OpenAI-compatible: rate limited, try again shortly": "OpenAI 호환: 요청 한도를 넘었습니다. 잠시 후 다시 시도하세요",
  "OpenAI-compatible: service unavailable, try again shortly": "OpenAI 호환: 서비스를 쓸 수 없습니다. 잠시 후 다시 시도하세요",
  "OpenAI-compatible: HTTP {0}{1}": "OpenAI 호환: HTTP {0}{1}",
  "The server rejected the API key (HTTP 401)": "서버가 API 키를 거부했습니다(HTTP 401)",
  "The API key cannot list these models (HTTP 403)": "이 API 키로는 모델 목록을 볼 수 없습니다(HTTP 403)",
  "Model discovery is not supported at this URL (HTTP 404)": "이 URL은 모델 찾기를 지원하지 않습니다(HTTP 404)",
  "The server is rate limiting requests (HTTP 429)": "서버가 요청 수를 제한하고 있습니다(HTTP 429)",
  "The server is unavailable (HTTP {0})": "서버를 쓸 수 없습니다(HTTP {0})",
  "The server redirected the request; use its direct API URL (HTTP {0})":
    "서버가 요청을 다른 주소로 보냈습니다. 직접 API URL을 쓰세요(HTTP {0})",
  "Model discovery failed (HTTP {0})": "모델 찾기 실패(HTTP {0})",
  "Hermes: the API server rejected the key": "Hermes: API 서버가 키를 거부했습니다",
  "The on-phone model needs iOS 26 or later with Apple Intelligence.":
    "휴대폰 내장 모델은 Apple Intelligence가 있는 iOS 26 이상이 필요합니다.",
  "This iPhone doesn't support Apple Intelligence, which the on-phone model uses.":
    "이 iPhone은 휴대폰 내장 모델이 쓰는 Apple Intelligence를 지원하지 않습니다.",
  "Turn on Apple Intelligence (iOS Settings > Apple Intelligence & Siri) to use the on-phone model.":
    "휴대폰 내장 모델을 쓰려면 Apple Intelligence를 켜세요(iOS 설정 > Apple Intelligence 및 Siri).",
  "Apple Intelligence is still downloading its model. Try again later.":
    "Apple Intelligence가 아직 모델을 다운로드하는 중입니다. 나중에 다시 시도하세요.",
  "Apple Intelligence's on-device model is unavailable right now.": "지금은 Apple Intelligence의 기기 내 모델을 쓸 수 없습니다.",

  // ---- Transcription (cloud and on-device) ----
  "Moonshine (English)": "Moonshine(영어)",
  "Whisper (English, base)": "Whisper(영어, base)",
  "No {0} key set; using on-device voice.": "{0} 키가 설정되지 않아 기기 내 음성 인식을 사용합니다.",
  "No Whisper server URL set; using on-device voice.": "Whisper 서버 URL이 설정되지 않아 기기 내 음성 인식을 사용합니다.",
  "Transcription connection failed: {0}": "받아쓰기 연결 실패: {0}",
  "Connection lost. Reconnecting in {0}s...": "연결이 중단되었습니다. {0}초 후 다시 연결합니다...",
  "ElevenLabs connection closed.": "ElevenLabs 연결이 닫혔습니다.",
  "ElevenLabs connection failed: {0}": "ElevenLabs 연결 실패: {0}",
  "ElevenLabs send failed.": "ElevenLabs 전송에 실패했습니다.",
  "ElevenLabs send failed: {0}": "ElevenLabs 전송 실패: {0}",
  "ElevenLabs rate limited.": "ElevenLabs 요청 한도를 넘었습니다.",
  "OpenAI connection closed.": "OpenAI 연결이 닫혔습니다.",
  "OpenAI connection failed: {0}": "OpenAI 연결 실패: {0}",
  "OpenAI send failed.": "OpenAI 전송에 실패했습니다.",
  "OpenAI send failed: {0}": "OpenAI 전송 실패: {0}",
  "Soniox connection closed.": "Soniox 연결이 닫혔습니다.",
  "Soniox connection failed: {0}": "Soniox 연결 실패: {0}",
  "Soniox audio send failed.": "Soniox 오디오 전송에 실패했습니다.",
  "Soniox send failed.": "Soniox 전송에 실패했습니다.",
  "Soniox send failed: {0}": "Soniox 전송 실패: {0}",
  "Soniox session ended; restarting transcription.": "Soniox 세션이 끝나 받아쓰기를 다시 시작합니다.",
  "Whisper server returned {0} for /models.": "Whisper 서버의 /models 응답: {0}",
  "Whisper server unreachable: {0}": "Whisper 서버에 연결할 수 없음: {0}",
  "Whisper server request failed: {0}": "Whisper 서버 요청 실패: {0}",
  "Ignored \u2014 not your enrolled voice (match {0}%).": "무시함: 등록한 목소리가 아닙니다(일치도 {0}%).",

  // ---- Media: Apple Music, Android sessions, Spotify ----
  "Media controller unavailable.": "미디어 컨트롤러를 쓸 수 없습니다.",
  "Apple Music access is required.": "Apple Music 접근 권한이 필요합니다.",
  "Nothing is playing in Apple Music.": "Apple Music에서 재생 중인 항목이 없습니다.",
  "Faceclaw needs access to Apple Music to show and control what's playing. Tap, then allow access on your phone.":
    "재생 중인 항목을 보여 주고 제어하려면 Faceclaw에 Apple Music 접근 권한이 필요합니다. 탭한 다음 휴대폰에서 접근을 허용하세요.",
  "Faceclaw needs access to Apple Music to show and control what's playing. Tap, then allow access on your phone. For Spotify, sign in from the app menu instead.":
    "재생 중인 항목을 보여 주고 제어하려면 Faceclaw에 Apple Music 접근 권한이 필요합니다. 탭한 다음 휴대폰에서 접근을 허용하세요. Spotify는 대신 앱 메뉴에서 로그인하세요.",
  "Apple Music access needed": "Apple Music 접근 필요",
  "allow access": "접근 허용",
  "Apple Music Access": "Apple Music 접근",
  "Allow Media & Apple Music access in Settings to show and control Apple Music on your glasses.":
    "안경에서 Apple Music을 보여 주고 제어하려면 설정에서 미디어 및 Apple Music 접근을 허용하세요.",
  "Apple Music Access Restricted": "Apple Music 접근 제한됨",
  "Media library access is restricted on this iPhone. Check Screen Time or device management settings.":
    "이 iPhone에서는 미디어 보관함 접근이 제한되어 있습니다. 스크린 타임 또는 기기 관리 설정을 확인하세요.",
  "Notification access is required to control Android media sessions. Tap to open settings.":
    "Android 미디어 세션을 제어하려면 알림 접근 권한이 필요합니다. 탭하여 설정을 여세요.",
  "Notification access needed": "알림 접근 필요",
  "open settings": "설정 열기",
  "Sign in to Spotify from the Music app menu to show and control Spotify.":
    "Spotify를 보여 주고 제어하려면 음악 앱 메뉴에서 Spotify에 로그인하세요.",
  "Spotify sign-in needed": "Spotify 로그인 필요",
  "open the menu": "메뉴 열기",
  "Not signed in to Spotify.": "Spotify에 로그인하지 않았습니다.",
  "Nothing is playing on Spotify.": "Spotify에서 재생 중인 항목이 없습니다.",
  "Advertisement": "광고",
  "Shuffle: on": "셔플: 켜짐",
  "Shuffle: off": "셔플: 꺼짐",
  "Repeat: off": "반복: 꺼짐",
  "Repeat: all": "반복: 전체",
  "Repeat: one": "반복: 한 곡",
  "Like song": "좋아요",
  "Unlike song": "좋아요 취소",
  "Recently played": "최근 재생",
  "Playlists": "재생목록",
  "Liked Songs": "좋아요 표시한 곡",
  "Albums": "앨범",
  "Artists": "아티스트",

  // ---- Nightscout ----
  "Nightscout unavailable.": "Nightscout를 쓸 수 없습니다.",
  "Configure Nightscout site URL and API token.": "Nightscout 사이트 URL과 API 토큰을 설정하세요.",
  "Nightscout updated.": "Nightscout를 업데이트했습니다.",
  "No Nightscout glucose entries.": "Nightscout 혈당 기록이 없습니다.",
  "Nightscout refresh failed: {0}": "Nightscout 새로 고침 실패: {0}",

  // ---- Weather ----
  "Location permission is required for local weather.": "현재 위치의 날씨를 보려면 위치 권한이 필요합니다.",
  "Getting current location...": "현재 위치를 확인하는 중...",
  "Loading weather...": "날씨를 불러오는 중...",
  "Weather updated.": "날씨를 업데이트했습니다.",
  "Couldn't reach the weather service. Check the phone's connection and retry.":
    "날씨 서비스에 연결할 수 없습니다. 휴대폰 연결을 확인하고 다시 시도하세요.",
  "Mostly Clear": "대체로 맑음",
  "Partly Cloudy": "구름 조금",
  "Overcast": "흐림",
  "Freezing Fog": "어는 안개",
  "Light Drizzle": "약한 이슬비",
  "Heavy Drizzle": "강한 이슬비",
  "Light Freezing Drizzle": "약한 어는 이슬비",
  "Freezing Drizzle": "어는 이슬비",
  "Light Rain": "약한 비",
  "Heavy Rain": "강한 비",
  "Light Freezing Rain": "약한 어는 비",
  "Freezing Rain": "어는 비",
  "Light Snow": "약한 눈",
  "Heavy Snow": "강한 눈",
  "Snow Grains": "싸락눈",
  "Light Rain Showers": "약한 소나기",
  "Rain Showers": "소나기",
  "Heavy Rain Showers": "강한 소나기",
  "Light Snow Showers": "약한 소낙눈",
  "Heavy Snow Showers": "강한 소낙눈",
  "Thunderstorms and Hail": "뇌우와 우박",
  "Thunderstorms and Heavy Hail": "뇌우와 강한 우박",

  // ---- Terminal mirror and SSH ----
  "unknown error": "알 수 없는 오류",
  "bad failure payload: {0}": "잘못된 실패 데이터: {0}",
  "Host key not yet trusted.": "아직 신뢰하지 않은 호스트 키입니다.",
  "HOST KEY CHANGED; refusing to connect.": "호스트 키가 바뀌었습니다. 연결을 거부합니다.",
  "Authentication failed.": "인증에 실패했습니다.",
};
