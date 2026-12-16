# Türkiye Koşusu: 7 Bölge (3D Endless Runner & Web Prototipi)

Türkiye'nin 7 coğrafi bölgesini kesintisiz geçişlerle sunan, *Subway Surfers* tarzı 3 şeritli sonsuz koşu oyunu projesi. Proje hem **Unity 3D** kaynak kodlarını hem de **Three.js** tabanlı oynanabilir **3D Web Prototipi**ni (`WebPrototype/`) içerir.

## Özellikler
- **3 Şeritli Akıcı Koşu Mekaniği:** Dokunmatik kaydırma (Swipe) ve klavye (`A/D` veya `Sol/Sağ`, `W/S` veya `Yukarı/Aşağı`, `Space`) desteği, *Coyote Time*, *Jump Buffering* ve havadayken hızlı iniş (*Fast-Fall*).
- **7 Bölge Dinamik Geçiş Sistemi:** Marmara (İstanbul), İç Anadolu (Kapadokya), Karadeniz, Ege, Akdeniz, Doğu Anadolu ve Güneydoğu Anadolu arasında sis/ışık/arka plan harmanlamalı kesintisiz geçişler.
- **Zero-GC Object Pooling:** `TrackChunk` parçaları için ön-ısıtmalı havuz mimarisi ve uzun koşularda kayan orijin (*Floating Origin*) koruması.
- **Yerelleştirilmiş Öğeler:** *Altın Lira*, *Kapadokya Sıcak Hava Balonu*, *Uçan Halı*, *Nazar Boncuğu*, *Nostaljik Tramvay*, *Sarı Taksi* ve *Simit Arabası*.
- **3D Web Prototipi (`WebPrototype/`):** Three.js + GLB karakter modelleri (`Xbot.glb`, `Soldier.glb`), ülke/bayrak temaları, mağaza, günlük görevler ve liderlik tablosu (`serve.ps1` API'si veya statik barındırmada `leaderboard.json` + tarayıcı kaydı yedeği).

## 3D Web Prototipini Çalıştırma
1. `WebPrototype/OyunuBaslat.bat` dosyasına çift tıklayın (Windows üzerinde `http://127.0.0.1:8123` adresinde yerel sunucuyu başlatır ve tarayıcıyı açar).
2. Alternatif olarak PowerShell içinden:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\WebPrototype\serve.ps1 -Port 8123
   ```

## Unity'de Açma Adımları
1. **Unity Hub**'ı açın ve **Add -> Add project from disk** seçeneği ile bu klasörü (`TurkiyeKosusu`) seçin (proje sürümü: **Unity 2022.3.40f1**).
2. Proje açıldığında üst menüden **`Turkiye Kosusu -> 7 Bolge Assetlerini Olustur`** komutunu çalıştırarak 7 bölge `ScriptableObject` dosyasını tek tıkla üretin.
3. Sahne kurulumu için [SCENE_HIERARCHY.md](Assets/_Project/Scenes/SCENE_HIERARCHY.md) rehberini takip edin.

## Proje Yapısı
- `Assets/_Project/` — Unity C# scriptleri, sahne hiyerarşisi dokümanı ve editör araçları
- `Packages/` & `ProjectSettings/` — Unity proje yapılandırması
- `WebPrototype/` — Three.js tabanlı 3D tarayıcı prototipi ve yerel sunucu scriptleri
