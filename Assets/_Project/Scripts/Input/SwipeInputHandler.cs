using System;
using UnityEngine;

namespace TurkiyeKosusu.Input
{
    /// <summary>
    /// Mobil dokunmatik kaydırma (swipe) ve çift dokunuş hareketlerini algılar;
    /// geliştirme sırasında Unity Editör içinde klavye ve fare sürüklemesini de destekler.
    /// </summary>
    public class SwipeInputHandler : MonoBehaviour
    {
        [Header("Kaydırma Hassasiyeti")]
        [Tooltip("Algılama için gereken minimum kaydırma mesafesi (inç cinsinden).")]
        [SerializeField] private float _minSwipeDistanceInches = 0.22f;
        [SerializeField] private float _fallbackDpi = 160f;
        [SerializeField] private float _doubleTapMaxDelay = 0.30f;

        /// <summary>Sola kaydırmada -1, sağa kaydırmada +1 üretir.</summary>
        public event Action<int> OnHorizontalSwipe;
        public event Action OnSwipeUp;
        public event Action OnSwipeDown;
        public event Action OnDoubleTap;

        private Vector2 _pointerStartPos;
        private bool _isTrackingPointer;
        private bool _swipeConsumed;
        private float _lastTapTime = -1f;

        private float MinSwipePixels
        {
            get
            {
                float dpi = Screen.dpi > 0f ? Screen.dpi : _fallbackDpi;
                return _minSwipeDistanceInches * dpi;
            }
        }

        private void Update()
        {
            HandleKeyboardInput();
            HandlePointerAndTouchInput();
        }

        private void HandleKeyboardInput()
        {
            if (UnityEngine.Input.GetKeyDown(KeyCode.A) || UnityEngine.Input.GetKeyDown(KeyCode.LeftArrow))
            {
                OnHorizontalSwipe?.Invoke(-1);
            }
            else if (UnityEngine.Input.GetKeyDown(KeyCode.D) || UnityEngine.Input.GetKeyDown(KeyCode.RightArrow))
            {
                OnHorizontalSwipe?.Invoke(1);
            }

            if (UnityEngine.Input.GetKeyDown(KeyCode.W) || UnityEngine.Input.GetKeyDown(KeyCode.UpArrow))
            {
                OnSwipeUp?.Invoke();
            }
            else if (UnityEngine.Input.GetKeyDown(KeyCode.S) || UnityEngine.Input.GetKeyDown(KeyCode.DownArrow))
            {
                OnSwipeDown?.Invoke();
            }

            if (UnityEngine.Input.GetKeyDown(KeyCode.Space))
            {
                OnDoubleTap?.Invoke();
            }
        }

        private void HandlePointerAndTouchInput()
        {
            if (UnityEngine.Input.touchCount > 0)
            {
                Touch touch = UnityEngine.Input.GetTouch(0);
                ProcessPointerPhase(touch.phase, touch.position);
                return;
            }

#if UNITY_EDITOR || UNITY_STANDALONE
            if (UnityEngine.Input.GetMouseButtonDown(0))
            {
                ProcessPointerPhase(TouchPhase.Began, UnityEngine.Input.mousePosition);
            }
            else if (UnityEngine.Input.GetMouseButton(0))
            {
                ProcessPointerPhase(TouchPhase.Moved, UnityEngine.Input.mousePosition);
            }
            else if (UnityEngine.Input.GetMouseButtonUp(0))
            {
                ProcessPointerPhase(TouchPhase.Ended, UnityEngine.Input.mousePosition);
            }
#endif
        }

        private void ProcessPointerPhase(TouchPhase phase, Vector2 position)
        {
            switch (phase)
            {
                case TouchPhase.Began:
                    _pointerStartPos = position;
                    _isTrackingPointer = true;
                    _swipeConsumed = false;
                    break;

                case TouchPhase.Moved:
                case TouchPhase.Stationary:
                    if (_isTrackingPointer && !_swipeConsumed)
                    {
                        TryConsumeSwipe(position - _pointerStartPos);
                    }
                    break;

                case TouchPhase.Ended:
                case TouchPhase.Canceled:
                    if (_isTrackingPointer && !_swipeConsumed)
                    {
                        DetectTap(position - _pointerStartPos);
                    }
                    _isTrackingPointer = false;
                    _swipeConsumed = false;
                    break;
            }
        }

        private void TryConsumeSwipe(Vector2 delta)
        {
            if (delta.magnitude < MinSwipePixels)
            {
                return;
            }

            _swipeConsumed = true;

            if (Mathf.Abs(delta.x) > Mathf.Abs(delta.y))
            {
                OnHorizontalSwipe?.Invoke(delta.x > 0f ? 1 : -1);
            }
            else
            {
                if (delta.y > 0f)
                {
                    OnSwipeUp?.Invoke();
                }
                else
                {
                    OnSwipeDown?.Invoke();
                }
            }
        }

        private void DetectTap(Vector2 delta)
        {
            if (delta.magnitude >= MinSwipePixels)
            {
                return;
            }

            float now = Time.unscaledTime;
            if (now - _lastTapTime <= _doubleTapMaxDelay)
            {
                _lastTapTime = -1f;
                OnDoubleTap?.Invoke();
            }
            else
            {
                _lastTapTime = now;
            }
        }
    }
}
