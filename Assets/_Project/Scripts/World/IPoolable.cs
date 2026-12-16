namespace TurkiyeKosusu.World
{
    /// <summary>
    /// ObjectPool tarafından yönetilen nesnelerin havuza giriş ve çıkış yaşam döngüsü arayüzü.
    /// </summary>
    public interface IPoolable
    {
        void OnSpawnFromPool();
        void OnReturnToPool();
    }
}
