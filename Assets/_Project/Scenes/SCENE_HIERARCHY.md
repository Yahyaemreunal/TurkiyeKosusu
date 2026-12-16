# Unity Sahne Kurulum Rehberi (`Gameplay.unity`)

Aşağıdaki adımlarla `Assets/_Project/Scripts/` içindeki tüm kodları birkaç dakikada çalışan bir prototip sahneye bağlayabilirsiniz:

## 1. Sahne Hiyerarşisi
```text
Gameplay
├── GameManager                 (GameManager.cs)
├── InputManager                (SwipeInputHandler.cs)
├── WorldChunkSpawner           (WorldChunkSpawner.cs)
├── Main Camera                 (RunnerCameraFollow.cs -> Target: PlayerRunner)
├── Directional Light
├── PlayerRunner                (CharacterController + PlayerRunnerController.cs)
│   ├── VisualBody              (Capsule veya 3D Karakter Modeli - Collider'sız!)
│   ├── HoverboardMount         (Uçan Halı modeli - başlangıçta pasif)
│   ├── BalloonMount            (Kapadokya Sıcak Hava Balonu - başlangıçta pasif)
│   └── NazarShieldAura         (Mavi saydam küre - başlangıçta pasif)
├── TrackPoolContainer          (Boş Transform)
└── GameplayCanvas              (GameHUDController.cs)
```

## 2. İlk Yol Parçası (Chunk) Prefabı Hazırlama
1. `Create Empty` -> `Chunk_Marmara_01` oluşturun ve `TrackChunk.cs` ekleyin (`ChunkLength = 30`).
2. Altına `Plane` veya `Cube` ile `Z = 0..30`, genişlik `9` (3 şerit x `2.5` + kaldırım payı) olacak şekilde zemin yerleştirin (Merkezi `Z = 15` konumunda olsun ki pivot `Z = 0` başlangıç noktasında kalsın).
3. Şerit merkezleri (`X = -2.5`, `X = 0`, `X = +2.5`) üzerine engel prefabları (`Obstacle.cs`) ve Altın Lira / Güçlendirici (`Collectible.cs`) yerleştirin.
4. Prefab olarak `Assets/_Project/Prefabs/Chunks/` içine kaydedin.

## 3. 7 Bölgeyi Tek Tıkla Oluşturma
1. Unity üst menüsünden **`Turkiye Kosusu -> 7 Bolge Assetlerini Olustur`** seçin.
2. `Assets/_Project/Data/Regions/` klasöründeki `01_Marmara` ... `07_GuneydoguAnadolu` dosyalarına kendi chunk prefablarınızı atayın.
3. Bu 7 asset'i `WorldChunkSpawner` bileşenindeki `Regions` dizisine sırayla sürükleyin ve `Play` tuşuna basın!
