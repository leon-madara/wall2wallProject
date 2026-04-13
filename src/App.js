import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Stage, Layer, Image as KonvaImage, Circle } from 'react-konva';
import Webcam from 'react-webcam';
import Header from './Header';
import HeroSection from './HeroSection';
import './App.css';
import perspective from 'perspective-transform';

function App() {
  const [showVisualizer, setShowVisualizer] = useState(false);
  const [image, setImage] = useState(null);
  const [points, setPoints] = useState([]);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });

  const carpets = [
    { id: 1, name: 'Modern Grey', url: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?q=80&w=400&auto=format&fit=crop' },
    { id: 2, name: 'Classic Red', url: 'https://images.unsplash.com/photo-1582582621959-48d27397dc69?q=80&w=400&auto=format&fit=crop' },
    { id: 3, name: 'Persian Blue', url: 'https://images.unsplash.com/photo-1592338166547-5d0b98eb6c2f?q=80&w=400&auto=format&fit=crop' },
    { id: 4, name: 'Geometric', url: 'https://images.unsplash.com/photo-1620645608779-7f30018b10f8?q=80&w=400&auto=format&fit=crop' },
  ];

  const [selectedCarpet, setSelectedCarpet] = useState(carpets[0].url);

  const [useWebcam, setUseWebcam] = useState(false);

  const stageRef = useRef(null);
  const webcamRef = useRef(null);

  // We'll compute the CSS transform matrix when we have 4 points
  const [transformMatrix, setTransformMatrix] = useState('');

  const loadImage = (src) => {
    const img = new window.Image();
    img.src = src;
    img.onload = () => {
      const maxWidth = window.innerWidth * 0.8;
      const maxHeight = window.innerHeight * 0.7;

      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      if (height > maxHeight) {
        width = (width * maxHeight) / height;
        height = maxHeight;
      }

      setImageSize({ width, height });
      setImage(img);
      setPoints([]);
      setTransformMatrix('');
    };
  };

  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        loadImage(reader.result);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const captureWebcam = useCallback(() => {
    const imageSrc = webcamRef.current.getScreenshot();
    if (imageSrc) {
      loadImage(imageSrc);
      setUseWebcam(false); // Close webcam after taking photo
    }
  }, [webcamRef]);

  const handleStageClick = (e) => {
    if (points.length < 4) {
      const point = e.target.getStage().getPointerPosition();
      const newPoints = [...points, point];
      setPoints(newPoints);
    }
  };

  const resetPoints = () => {
    setPoints([]);
    setTransformMatrix('');
  };

  useEffect(() => {
    if (points.length === 4 && imageSize.width > 0) {
      // Create perspective transform
      // We map a square (the carpet image) to the 4 selected points.
      // Assuming carpet is a square, say 400x400
      const carpetWidth = 400;
      const carpetHeight = 400;

      const srcPts = [
        0, 0,
        carpetWidth, 0,
        carpetWidth, carpetHeight,
        0, carpetHeight
      ];

      const dstPts = [
        points[0].x, points[0].y,
        points[1].x, points[1].y,
        points[2].x, points[2].y,
        points[3].x, points[3].y
      ];

      const pers = perspective(srcPts, dstPts);
      const coeffs = pers.coeffs;

      // The perspective-transform library returns 8 coefficients (a, b, c, d, e, f, g, h).
      // A CSS matrix3d takes 16 values (column-major order):
      // [a, d, 0, g,
      //  b, e, 0, h,
      //  0, 0, 1, 0,
      //  c, f, 0, 1]
      // Where the 2D transform matrix is:
      // [a b c]
      // [d e f]
      // [g h 1]

      const a = coeffs[0];
      const b = coeffs[1];
      const c = coeffs[2];
      const d = coeffs[3];
      const e = coeffs[4];
      const f = coeffs[5];
      const g = coeffs[6];
      const h = coeffs[7];

      const matrix3d = `matrix3d(
        ${a}, ${d}, 0, ${g},
        ${b}, ${e}, 0, ${h},
        0, 0, 1, 0,
        ${c}, ${f}, 0, 1
      )`;

      setTransformMatrix(matrix3d);
    } else {
      setTransformMatrix('');
    }
  }, [points, imageSize]);


  return (
    <div className="App">
      <Header onStartVisualizer={() => setShowVisualizer(true)} />
      {!showVisualizer ? (
        <HeroSection
          onTryVisualizer={() => setShowVisualizer(true)}
          onExploreDesigns={() => alert('Explore Designs clicked!')}
        />
      ) : (
        <div style={{ padding: '80px 20px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h1>Wall-to-Wall Visualizer</h1>

          <div style={{ marginBottom: '20px', textAlign: 'center' }}>
            <h3>1. Select a Carpet Design</h3>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {carpets.map(carpet => (
                <div
                  key={carpet.id}
                  onClick={() => setSelectedCarpet(carpet.url)}
                  style={{
                    width: '80px',
                    height: '80px',
                    backgroundImage: `url(${carpet.url})`,
                    backgroundSize: 'cover',
                    cursor: 'pointer',
                    border: selectedCarpet === carpet.url ? '3px solid var(--brick)' : '2px solid transparent',
                    borderRadius: '8px',
                    boxShadow: selectedCarpet === carpet.url ? '0 0 10px rgba(185, 83, 64, 0.5)' : 'none',
                    transition: 'all 0.2s'
                  }}
                  title={carpet.name}
                />
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '10px' }}>
            <h3 style={{ textAlign: 'center' }}>2. Provide a Room Photo</h3>
          </div>

          {!useWebcam ? (
            <div style={{ marginBottom: '10px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
              <input type="file" accept="image/*" onChange={handleFileChange} id="file-upload" style={{ display: 'none' }} />
              <label htmlFor="file-upload" className="btn btn-secondary" style={{ padding: '8px 16px', color: 'var(--tamarind)', borderColor: 'var(--brick)', cursor: 'pointer' }}>
                Upload Photo
              </label>
              <span>or</span>
              <button className="btn btn-secondary" onClick={() => setUseWebcam(true)} style={{ padding: '8px 16px', color: 'var(--tamarind)', borderColor: 'var(--brick)' }}>
                Take Photo
              </button>

              <button onClick={resetPoints} disabled={points.length === 0} className="btn btn-primary" style={{ padding: '8px 16px' }}>
                Reset Points
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '20px' }}>
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                videoConstraints={{ facingMode: "environment" }}
                style={{ width: '100%', maxWidth: '600px', borderRadius: '8px', marginBottom: '10px' }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-primary" onClick={captureWebcam}>Capture</button>
                <button className="btn btn-secondary" onClick={() => setUseWebcam(false)} style={{ color: 'var(--tamarind)', borderColor: 'var(--brick)' }}>Cancel</button>
              </div>
            </div>
          )}

          {image && !useWebcam && (
            <div style={{ marginBottom: '10px', textAlign: 'center' }}>
              <h3>3. Map the Floor</h3>
              <p style={{ color: 'var(--tamarind)', maxWidth: '600px', margin: '0 auto' }}>
                {points.length < 4
                  ? `Click 4 points on the floor in order (top-left, top-right, bottom-right, bottom-left). Selected: ${points.length}/4`
                  : `Floor mapped! Choose a different design above or click "Reset Points" to map a different area.`}
              </p>
            </div>
          )}

          {image && !useWebcam && (
            <div
              className="stage-container"
              style={{
                position: 'relative',
                width: imageSize.width,
                height: imageSize.height,
                overflow: 'hidden'
              }}
            >
              {/* The interactive Stage for points */}
              <Stage
                width={imageSize.width}
                height={imageSize.height}
                onClick={handleStageClick}
                ref={stageRef}
                style={{ position: 'absolute', top: 0, left: 0, zIndex: 2, cursor: points.length < 4 ? 'crosshair' : 'default' }}
              >
                <Layer>
                  <KonvaImage image={image} width={imageSize.width} height={imageSize.height} />
                  {points.map((point, i) => (
                    <React.Fragment key={i}>
                      <Circle x={point.x} y={point.y} radius={6} fill="var(--brick)" stroke="white" strokeWidth={2} />
                      {/* Optional connecting lines can go here if we wanted them, but 4 points is enough */}
                    </React.Fragment>
                  ))}
                </Layer>
              </Stage>

              {/* The warped carpet overlay */}
              {transformMatrix && (
                <div style={{
                  position: 'absolute',
                  top: 0, left: 0,
                  width: '400px',
                  height: '400px',
                  backgroundImage: `url(${selectedCarpet})`,
                  backgroundSize: 'cover',
                  transformOrigin: '0 0',
                  transform: transformMatrix,
                  zIndex: 3, // Sit on top of image but points should maybe sit on top of carpet?
                  pointerEvents: 'none', // Let clicks pass through to stage
                  opacity: 0.8 // slight transparency to blend with lighting/shadows
                }} />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
