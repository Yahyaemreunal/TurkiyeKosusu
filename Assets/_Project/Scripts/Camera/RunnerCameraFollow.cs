using UnityEngine;

namespace TurkiyeKosusu.Camera
{
    /// <summary>
    /// Koşucu karakteri arkadan dinamik ve sarsıntısız biçimde takip eden kamera kontrolcüsü.
    /// Şerit değişimlerinde yumuşak yatay takip, Balon uçuşunda ise yükseklik uyumu sağlar.
    /// </summary>
    public class RunnerCameraFollow : MonoBehaviour
    {
        [Header("Hedef ve Konum Ofseti")]
        [SerializeField] private Transform _target;
        [SerializeField] private Vector3 _offset = new Vector3(0f, 4.8f, -7.5f);

        [Header("Yumuşatma Çarpanları")]
        [SerializeField] [Range(0f, 1f)] private float _horizontalFollowRatio = 0.55f;
        [SerializeField] private float _horizontalSmoothSpeed = 8f;
        [SerializeField] private float _verticalSmoothSpeed = 6f;

        private void LateUpdate()
        {
            if (_target == null)
            {
                return;
            }

            float dt = Time.deltaTime;
            float desiredX = _target.position.x * _horizontalFollowRatio + _offset.x;
            float desiredY = _target.position.y + _offset.y;
            float desiredZ = _target.position.z + _offset.z;

            Vector3 currentPos = transform.position;
            float nextX = Mathf.Lerp(currentPos.x, desiredX, 1f - Mathf.Exp(-_horizontalSmoothSpeed * dt));
            float nextY = Mathf.Lerp(currentPos.y, desiredY, 1f - Mathf.Exp(-_verticalSmoothSpeed * dt));

            transform.position = new Vector3(nextX, nextY, desiredZ);
        }
    }
}
