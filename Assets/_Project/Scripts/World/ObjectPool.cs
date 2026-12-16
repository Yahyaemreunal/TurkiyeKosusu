using System.Collections.Generic;
using UnityEngine;

namespace TurkiyeKosusu.World
{
    /// <summary>
    /// Çalışma zamanında çöp toplayıcı (GC) yükünü azaltmak için genel amaçlı Object Pool sınıfı.
    /// </summary>
    public class ObjectPool<T> where T : Component
    {
        private readonly T _prefab;
        private readonly Transform _parent;
        private readonly Queue<T> _available = new Queue<T>();

        public ObjectPool(T prefab, int initialSize, Transform parent = null)
        {
            _prefab = prefab;
            _parent = parent;

            for (int i = 0; i < initialSize; i++)
            {
                T instance = CreateNewInstance();
                instance.gameObject.SetActive(false);
                _available.Enqueue(instance);
            }
        }

        /// <summary>
        /// Havuzdan aktif bir nesne döndürür; havuz boşsa kontrollü şekilde yeni örnek üretir.
        /// </summary>
        public T Get()
        {
            T instance = _available.Count > 0 ? _available.Dequeue() : CreateNewInstance();
            instance.gameObject.SetActive(true);

            if (instance is IPoolable poolable)
            {
                poolable.OnSpawnFromPool();
            }

            return instance;
        }

        /// <summary>
        /// Kullanımı tamamlanan nesneyi sıfırlar ve tekrar havuza iade eder.
        /// </summary>
        public void Return(T instance)
        {
            if (instance == null)
            {
                return;
            }

            if (instance is IPoolable poolable)
            {
                poolable.OnReturnToPool();
            }

            instance.gameObject.SetActive(false);
            _available.Enqueue(instance);
        }

        private T CreateNewInstance()
        {
            T instance = Object.Instantiate(_prefab, _parent);
            return instance;
        }
    }
}
