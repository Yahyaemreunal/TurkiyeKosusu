namespace TurkiyeKosusu.Core
{
    /// <summary>
    /// Oyundaki 3 koşu şeridini temsil eder. Tam sayı değerleri merkezden x eksenindeki ofset çarpanıdır.
    /// </summary>
    public enum Lane
    {
        Left = -1,
        Center = 0,
        Right = 1
    }

    /// <summary>
    /// Oyunun anlık yaşam döngüsü durumları.
    /// </summary>
    public enum GameState
    {
        Ready,
        Playing,
        Paused,
        GameOver
    }

    /// <summary>
    /// Türkiye'nin 7 coğrafi bölgesini tanımlar.
    /// </summary>
    public enum RegionType
    {
        Marmara,
        IcAnadolu,
        Karadeniz,
        Ege,
        Akdeniz,
        DoguAnadolu,
        GuneydoguAnadolu
    }

    /// <summary>
    /// Yerelleştirilmiş toplanabilir güçlendirici türleri.
    /// </summary>
    public enum PowerUpType
    {
        None,
        KapadokyaBalonu, // Jetpack karşılığı: Gökyüzünde uçuş ve altın toplama
        UcanHali,        // Hoverboard karşılığı: Geçici çarpışma koruması
        NazarBoncugu,    // Kalkan karşılığı: Tek seferlik önden darbe emici
        AltinMiknatis,   // 3 şeritteki Altın Liraları çeker
        CifteCarpan      // Puan çarpanını geçici olarak 2x yapar
    }

    /// <summary>
    /// Kültürel ve şehir içi engel çeşitleri.
    /// </summary>
    public enum ObstacleType
    {
        NostaljikTramvay,
        SariTaksi,
        SimitArabasi,
        YolCalismasiAlcak,
        YolCalismasiYuksek,
        YolCalismasiTam
    }

    /// <summary>
    /// Oyuncunun ilgili engeli nasıl aşabileceğini belirtir.
    /// </summary>
    public enum ObstaclePassRule
    {
        ChangeLaneOnly,
        JumpOver,
        SlideUnder
    }
}
