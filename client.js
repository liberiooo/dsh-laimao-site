window.__ModuleLoader__.load({
  id: 'dsh-laimao-site',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef } = React;
    const qrcodeLib = (() => {
      const module = { exports: {} };
      const exports = module.exports;
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

      return module.exports;
    })();

    function makeQrSvg(text) {
      try {
        const qr = qrcodeLib(0, 'M');
        qr.addData(text);
        qr.make();
        return qr.createSvgTag({ cellSize: 6, margin: 2 });
      } catch (error) {
        return '';
      }
    }


    const SITE = 'https://limaoai.tv';
    const PLUGIN_VERSION = '0.7.16';
    const PROMO_CODE = 'LM8521';
    const API = 'https://api.limaoai.tv/api/app';
    const API_BASE = 'https://api.limaoai.tv/api';
    const SMS_ENDPOINT = `${API_BASE}/sms/send-code`;
    const CRED_REF = 'LIMAO_USER_TOKEN';
    const REGISTER_SOURCE = 'dsh';
    const WEB_REGISTER_SOURCE = 'dsh_web';
    const PROFILE_KEY = 'limao_profile';
    const PHONE_RE = /^1[3-9]\d{9}$/;
    const PANEL_ID = 'limao-site';
    const CAT_MARK = 'data:image/png;base64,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';

    const TEMPLATES = [
      { title: '口播复刻', desc: '替换人货场复刻同款口播种草视频', src: 'https://res.limaoai.tv/home/1.mp4' },
      { title: '动作复刻', desc: '复刻原视频动作与镜头表现', src: 'https://res.limaoai.tv/home/2.mp4' },
      { title: '人脸融合', desc: '融合多张人脸，生成全新虚拟形象', src: 'https://res.limaoai.tv/home/3.mp4' },
    ];

    const TEXT = {
      zh: {
        workspace: '进入工作台',
        eyebrow: '狸猫AI · LiMaoTV 实时作品流',
        title: '专业Ai电商视频创作工具',
        desc: '集合全球顶尖模型，为数字化团队打造，从灵感到成片，激发创作无限可能',
        newCanvas: '新建画布',
        quick: [
          { label: '无限画布', path: '/creation/recent' },
          { label: 'AI 图片', path: '/creation/ai-image' },
          { label: 'AI 视频', path: '/creation/ai-video' },
          { label: '艺人广场', path: '/expert-square' },
          { label: '肖像授权', path: '/portrait' },
        ],
        tvSub: '电商短视频灵感库，看看大家正在拍什么',
        viewOnSite: '查看全部',
        discover: '发现',
        loading: '正在加载作品',
        loadingShort: '加载中…',
        loadError: '暂时无法加载作品',
        retry: '重试',
        openSite: '打开 limaoai.tv',
        loadMore: '加载更多',
        noMore: '已经到底了',
        close: '关闭',
        badge: '复刻后',
        empty: '这个分类下还没有作品',
        footerDesc: '专业Ai电商视频创作工具，集合全球顶尖模型，为数字化团队打造，从灵感到成片，激发创作无限可能',
        rights: '© 2026 杭州莱茂信息科技有限公司 保留所有权利',
        icp: '浙ICP备2026039658号-2',
        terms: '用户协议',
        privacy: '隐私政策',
        about: '关于我们',
        workCount: (n) => `共 ${n} 个作品`,
        likes: (n) => `${n} 赞`,
      },
      en: {
        workspace: 'Open workspace',
        eyebrow: 'LiMao · live LiMaoTV feed',
        title: 'Professional AI e-commerce video studio',
        desc: 'Top models in one place, built for digital teams. From an idea to a finished film, create without limits.',
        newCanvas: 'New canvas',
        quick: [
          { label: 'Canvas', path: '/creation/recent' },
          { label: 'AI image', path: '/creation/ai-image' },
          { label: 'AI video', path: '/creation/ai-video' },
          { label: 'Talent square', path: '/expert-square' },
          { label: 'Portrait license', path: '/portrait' },
        ],
        tvSub: 'Short-form e-commerce inspiration from the LiMao community',
        viewOnSite: 'View all',
        discover: 'Discover',
        loading: 'Loading works',
        loadingShort: 'Loading…',
        loadError: 'Works are unavailable right now',
        retry: 'Retry',
        openSite: 'Open limaoai.tv',
        loadMore: 'Load more',
        noMore: 'No more works',
        close: 'Close',
        badge: 'After remix',
        empty: 'No works in this category yet',
        footerDesc: 'Professional AI e-commerce video creation. Top models in one place, from idea to finished film.',
        rights: '© 2026 Hangzhou Laimao Information Technology Co., Ltd.',
        icp: 'Zhejiang ICP No. 2026039658-2',
        terms: 'Terms',
        privacy: 'Privacy',
        about: 'About',
        workCount: (n) => `${n} works`,
        likes: (n) => `${n} likes`,
      },
    };

    function isZh(ctx) {
      try {
        const locale = ctx.get('locale');
        const active = locale && locale.getLocale && locale.getLocale().active;
        return !active || String(active).toLowerCase().startsWith('zh');
      } catch (error) {
        return true;
      }
    }

    function useLocaleVersion(ctx) {
      const [, bump] = useState(0);
      useEffect(() => {
        const locale = ctx.get('locale');
        if (!locale || typeof locale.subscribe !== 'function') return undefined;
        return locale.subscribe(() => bump((value) => value + 1));
      }, []);
    }

    async function fetchJson(url, signal) {
      const response = await fetch(url, {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (!payload || payload.code !== '0') {
        throw new Error((payload && payload.message) || 'Request failed');
      }
      return payload.data;
    }

    function feedUrl(categoryId, page) {
      const params = [`page=${page}`, 'limit=24'];
      if (categoryId) params.push(`categoryId=${encodeURIComponent(categoryId)}`);
      return `${API}/highlight-cards/preview-items?${params.join('&')}`;
    }

    function coverOf(work) {
      return (work && work.videos && work.videos.coverUrl) || '';
    }

    function videoOf(work) {
      const items = work && work.videos && work.videos.items;
      return Array.isArray(items) && items.length ? items[0] : '';
    }

    function likesOf(work) {
      const value = Number(work && (work.likes ?? work.virtualLikeCount));
      return Number.isFinite(value) ? value : 0;
    }

    function formatCount(value) {
      const number = Number(value) || 0;
      if (number >= 10000) return `${(number / 10000).toFixed(1).replace(/\.0$/, '')}万`;
      return String(number);
    }

    function isNewerVersion(latest, current) {
      const left = String(latest || '').split('.').map((part) => parseInt(part, 10) || 0);
      const right = String(current || '').split('.').map((part) => parseInt(part, 10) || 0);
      for (let index = 0; index < 3; index += 1) {
        if ((left[index] || 0) > (right[index] || 0)) return true;
        if ((left[index] || 0) < (right[index] || 0)) return false;
      }
      return false;
    }

    function readCachedAccount() {
      try {
        const raw = window.localStorage.getItem(PROFILE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (error) {
        return null;
      }
    }

    function accountOf(payload) {
      const data = payload || {};
      const source = data.userProfile || data.appUser || data;
      const name = source.nickname || source.username || source.displayName || source.name || '';
      const points = source.points ?? source.pointBalance ?? null;
      return { name, points };
    }

    async function postJson(url, body) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!payload || payload.code !== '0') {
        throw new Error((payload && payload.message) || `HTTP ${response.status}`);
      }
      return payload.data;
    }

    async function readProfile(token) {
      try {
        const response = await fetch(`${API}/user/profile`, {
          headers: { Accept: 'application/json', Authorization: token },
        });
        const payload = await response.json();
        if (!payload || payload.code !== '0' || !payload.data) return null;
        const data = payload.data;
        return {
          name: data.nickname || data.username || data.displayName || '',
          points: data.points ?? data.pointBalance ?? null,
        };
      } catch (error) {
        return null;
      }
    }

    const styles = `
.li-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
}
.li-modebar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
}
.li-mode-btn {
  height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  cursor: pointer;
}
.li-mode-btn.is-active { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
.li-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; }
.li-embed { flex: 1; min-height: 0; background: #0a010c; }
.li-embed-frame { width: 100%; height: 100%; border: 0; display: block; background: #0a010c; }
.li-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 22px 28px 40px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.li-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  font-size: 12.5px;
  line-height: 1;
  color: var(--dsw-alias-label-primary);
  text-decoration: none;
  background: transparent;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}
.li-btn:hover { background: var(--dsw-alias-bg-layer-1); border-color: var(--dsw-alias-border-l2); }
.li-btn-primary {
  background: var(--dsw-alias-label-primary);
  border-color: transparent;
  color: var(--dsw-alias-bg-base);
  font-weight: 600;
}
.li-btn-primary:hover { background: var(--dsw-alias-label-primary); opacity: 0.88; }
.li-hero {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 18px;
  padding: 28px;
  background:
    radial-gradient(120% 150% at 0% 0%, rgba(168, 200, 248, 0.16), transparent 58%),
    radial-gradient(90% 130% at 100% 6%, rgba(217, 168, 248, 0.14), transparent 62%),
    var(--dsw-alias-bg-layer-1);
}
.li-eyebrow {
  margin: 0 0 10px;
  font-size: 11.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--dsw-alias-label-secondary);
}
.li-hero h1 {
  margin: 0;
  font-size: clamp(22px, 2.6vw, 30px);
  line-height: 1.25;
  letter-spacing: -0.02em;
  font-weight: 700;
  max-width: 720px;
}
.li-hero-desc {
  margin: 10px 0 0;
  max-width: 640px;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--dsw-alias-label-secondary);
}
.li-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; margin-top: 18px; }
.li-quick { display: flex; flex-wrap: wrap; gap: 8px; }
.li-quick-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.4;
  text-decoration: none;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.li-quick-link:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.li-tool-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.li-task-list { display: flex; flex-direction: column; gap: 8px; }
.li-task-row { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.li-task-status { flex: none; padding: 2px 8px; border-radius: 999px; font-size: 11px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.li-task-model { flex: none; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.li-task-prompt { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--dsw-alias-label-primary); }
.li-task-link { flex: none; font-size: 12px; color: var(--dsw-alias-brand-primary); text-decoration: none; }
.li-task-empty { margin: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.li-promo { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.li-promo-text { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.li-promo-text strong { font-size: 13px; color: var(--dsw-alias-label-primary); }
.li-promo-actions { display: flex; align-items: center; gap: 8px; }
.li-promo-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14px; font-weight: 700; letter-spacing: 0.5px; }
.li-tool-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 16px;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: inherit;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.li-tool-card::before { content: ''; position: absolute; inset: 0; pointer-events: none; }
.li-tool-blue::before { background: radial-gradient(120% 120% at 0% 0%, rgba(96, 165, 250, 0.32), transparent 62%); }
.li-tool-pink::before { background: radial-gradient(120% 120% at 0% 0%, rgba(244, 114, 182, 0.28), transparent 62%); }
.li-tool-violet::before { background: radial-gradient(120% 120% at 0% 0%, rgba(167, 139, 250, 0.28), transparent 62%); }
.li-tool-amber::before { background: radial-gradient(120% 120% at 0% 0%, rgba(251, 191, 36, 0.24), transparent 62%); }
.li-tool-card:hover { border-color: var(--dsw-alias-border-l2); transform: translateY(-1px); }
.li-tool-card > * { position: relative; }
.li-tool-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.li-tool-title { font-size: 14px; font-weight: 650; }
.li-tool-desc { font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.li-tool-arrow { position: absolute; top: 16px; right: 14px; color: var(--dsw-alias-label-secondary); }
.li-site-entry {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  width: 100%;
  padding: 18px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px;
  background: linear-gradient(120deg, rgba(96, 165, 250, 0.18), rgba(167, 139, 250, 0.12));
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.li-site-entry-title { font-size: 15px; font-weight: 650; }
.li-site-entry-desc { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.li-site-entry-arrow { position: absolute; top: 18px; right: 16px; color: var(--dsw-alias-label-secondary); }
.li-update-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2);
  font-size: 12px;
}
.li-update-text { flex: 1; display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; color: var(--dsw-alias-label-primary); }
.li-update-how { color: var(--dsw-alias-label-secondary); font-size: 11px; }
.li-tools-page { display: flex; flex-direction: column; gap: 18px; }
.li-agent-tools { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.li-agent-tool {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.li-agent-tool-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.li-agent-tool-name {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: var(--dsw-alias-label-primary);
}
.li-agent-tool-badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  white-space: nowrap;
}
.li-agent-tool-desc { margin: 0; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.li-agent-tool-param { margin: 0; font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }


.li-shortcuts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.li-shortcut {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px;
  overflow: hidden;
  background: var(--dsw-alias-bg-layer-1);
  color: inherit;
  text-decoration: none;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.li-shortcut:hover { border-color: var(--dsw-alias-border-l2); transform: translateY(-1px); }
.li-shortcut-media {
  position: relative;
  display: block;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--dsw-alias-bg-layer-2);
}
.li-shortcut-media video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.li-shortcut-badge {
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(10, 1, 12, 0.62);
  color: #fff;
  font-size: 10.5px;
  letter-spacing: 0.02em;
  backdrop-filter: blur(6px);
}
.li-shortcut-body { display: flex; flex-direction: column; gap: 3px; padding: 10px 12px 12px; }
.li-shortcut-title { font-size: 13px; font-weight: 600; }
.li-shortcut-desc {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.li-shortcut-new {
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 100%;
  padding: 18px 12px;
  border-style: dashed;
  background: transparent;
}
.li-shortcut-new .li-new-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.li-shortcut-new .li-new-label { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.li-section { display: flex; flex-direction: column; gap: 12px; }
.li-section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
.li-section-head h2 { margin: 0; font-size: 18px; letter-spacing: -0.01em; }
.li-section-sub { margin: 4px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.li-text-link {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  text-decoration: none;
  white-space: nowrap;
}
.li-text-link:hover { color: var(--dsw-alias-label-primary); }
.li-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
.li-tab {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.5;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}
.li-tab:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.li-tab.is-active {
  color: var(--dsw-alias-label-primary);
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-layer-2);
}
.li-feed-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.li-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 12px;
}
.li-card {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  overflow: hidden;
  aspect-ratio: 3 / 4;
  background: var(--dsw-alias-bg-layer-1);
  color: #fff;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.li-card:hover { border-color: var(--dsw-alias-border-l2); transform: translateY(-1px); }
.li-card img { width: 100%; height: 100%; object-fit: cover; display: block; }
.li-card-empty {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  background: linear-gradient(150deg, rgba(168, 200, 248, 0.22), rgba(217, 168, 248, 0.16));
  color: rgba(255, 255, 255, 0.85);
}
.li-card-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10, 1, 12, 0) 42%, rgba(10, 1, 12, 0.82) 100%);
  pointer-events: none;
}
.li-card-likes {
  position: absolute;
  top: 8px;
  right: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(10, 1, 12, 0.5);
  color: #fff;
  font-size: 10.5px;
  backdrop-filter: blur(6px);
  pointer-events: none;
}
.li-card-meta {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px;
  pointer-events: none;
}
.li-card-title {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
}
.li-card-author { font-size: 10.5px; color: rgba(255, 255, 255, 0.76); }
.li-feed-foot { display: flex; justify-content: center; padding-top: 4px; }
.li-more {
  min-width: 128px;
  height: 32px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  cursor: pointer;
}
.li-more:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); }
.li-more:disabled { opacity: 0.5; cursor: default; }
.li-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 36px 16px;
  border: 1px dashed var(--dsw-alias-border-l1);
  border-radius: 14px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  text-align: center;
}
.li-status .li-btn { margin-top: 2px; }
.li-spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid var(--dsw-alias-border-l2);
  border-top-color: var(--dsw-alias-label-primary);
  animation: li-spin 0.8s linear infinite;
}
.li-skeleton { aspect-ratio: 3 / 4; border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.li-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 18px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  font-size: 11.5px;
  line-height: 1.7;
  color: var(--dsw-alias-label-secondary);
}
.li-footer-links { display: flex; flex-wrap: wrap; gap: 14px; }
.li-footer a { color: inherit; text-decoration: none; }
.li-footer a:hover { color: var(--dsw-alias-label-primary); }
.li-modal {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(6, 4, 10, 0.66);
  backdrop-filter: blur(6px);
}
.li-modal-box {
  position: relative;
  width: min(880px, 94vw);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.45);
}
.li-modal-video { width: 100%; max-height: 66vh; background: #000; display: block; }
.li-modal-meta { display: flex; flex-direction: column; gap: 4px; padding: 12px 16px 16px; }
.li-modal-title { font-size: 14px; font-weight: 600; }
.li-modal-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.li-modal-close {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(10, 1, 12, 0.56);
  color: #fff;
  cursor: pointer;
  backdrop-filter: blur(6px);
}
.li-modal-close:hover { background: rgba(10, 1, 12, 0.8); }
.li-account { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.li-account-status { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.li-account-link {
  display: inline-flex;
  align-items: center;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.5;
  text-decoration: none;
  cursor: pointer;
}
.li-account-link:hover { color: var(--dsw-alias-label-primary); }
.li-login-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(6, 4, 10, 0.66);
  backdrop-filter: blur(6px);
}
.li-login-box {
  position: relative;
  width: min(420px, 94vw);
  max-height: 88vh;
  overflow: auto;
  padding: 20px 20px 22px;
  border-radius: 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.45);
}
.li-login-title { margin: 0 0 14px; font-size: 16px; }
.li-login-close { top: 12px; right: 12px; }
.li-login-tabs { display: flex; gap: 6px; margin-bottom: 14px; }
.li-login-tab {
  flex: 1;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  cursor: pointer;
}
.li-login-tab.is-active { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
.li-login-error { margin: 0 0 10px; font-size: 12px; color: var(--dsw-alias-state-error-primary); }
.li-login-body { display: flex; flex-direction: column; gap: 10px; }
.li-token-input { min-height: 88px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; line-height: 1.5; }
.li-login-hint { margin: 0; font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.li-qr-code { width: 240px; height: 240px; margin: 0 auto; padding: 8px; border-radius: 10px; background: #fff; }
.li-qr-code svg { width: 100%; height: 100%; display: block; }
.li-qr-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.li-qr-frame { width: 280px; height: 340px; border: 0; border-radius: 12px; background: #fff; }
.li-input {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  outline: none;
}
.li-input:focus { border-color: var(--dsw-alias-brand-primary); }
.li-input::placeholder { color: var(--dsw-alias-label-secondary); }
.li-code-row { display: flex; gap: 8px; }
.li-code-row .li-input { flex: 1; min-width: 0; }
.li-code-btn {
  flex: 0 0 112px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  cursor: pointer;
}
.li-code-btn:disabled { opacity: 0.5; cursor: default; }
.li-login-submit { width: 100%; justify-content: center; margin-top: 2px; }
@keyframes li-spin { to { transform: rotate(360deg); } }
@media (max-width: 860px) {
  .li-inner { padding: 18px 16px 32px; }
  .li-shortcuts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .li-tool-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .li-agent-tools { grid-template-columns: 1fr; }
  .li-grid { grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); }
}
@media (prefers-reduced-motion: reduce) {
  .li-spinner { animation: none; }
  .li-shortcut, .li-card { transition: none; }
}
`;

    const ICON_PLUS = h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M12 5v14M5 12h14' }));
    const ICON_PLAY = h('svg', { viewBox: '0 0 24 24', width: 26, height: 26, fill: 'currentColor', 'aria-hidden': 'true' }, h('path', { d: 'M8 5.5v13l11-6.5z' }));
    const ICON_HEART = h('svg', { viewBox: '0 0 24 24', width: 11, height: 11, fill: 'currentColor', 'aria-hidden': 'true' }, h('path', { d: 'M12 20.3 4.9 13.4a4.6 4.6 0 0 1 6.5-6.5l.6.6.6-.6a4.6 4.6 0 0 1 6.5 6.5z' }));
    const ICON_ARROW = h('svg', { viewBox: '0 0 24 24', width: 12, height: 12, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M7 17 17 7M9 7h8v8' }));
    const ICON_CLOSE = h('svg', { viewBox: '0 0 24 24', width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M6 6l12 12M18 6 6 18' }));


    const ICON_IMAGE = h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
      h('rect', { key: 'r', x: 3, y: 4, width: 18, height: 16, rx: 3 }),
      h('circle', { key: 'c', cx: 9, cy: 10, r: 1.6 }),
      h('path', { key: 'p', d: 'M21 16l-5-5-7 7' }),
    ]);
    const ICON_VIDEO = h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
      h('rect', { key: 'r', x: 3, y: 5, width: 18, height: 14, rx: 3 }),
      h('path', { key: 'p', d: 'M10 9l5 3-5 3z', fill: 'currentColor', stroke: 'none' }),
    ]);
    const ICON_CANVAS = h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
      h('rect', { key: 'a', x: 3, y: 3, width: 7, height: 7, rx: 1.5 }),
      h('rect', { key: 'b', x: 14, y: 3, width: 7, height: 7, rx: 1.5 }),
      h('rect', { key: 'c', x: 3, y: 14, width: 7, height: 7, rx: 1.5 }),
      h('rect', { key: 'd', x: 14, y: 14, width: 7, height: 7, rx: 1.5 }),
    ]);
    const ICON_REPLICA = h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
      h('path', { key: 'a', d: 'M4 9V5h4' }),
      h('path', { key: 'b', d: 'M4 5a8 8 0 0 1 14 3' }),
      h('path', { key: 'c', d: 'M20 15v4h-4' }),
      h('path', { key: 'd', d: 'M20 19a8 8 0 0 1-14-3' }),
    ]);

    const TOOLS = [
      { key: 'image', title: 'AI 图片', desc: '商品图、海报、模特图', path: '/creation/ai-image', tone: 'blue', icon: ICON_IMAGE },
      { key: 'video', title: 'AI 视频', desc: '提示词 / 素材生成短视频', path: '/creation/ai-video', tone: 'pink', icon: ICON_VIDEO },
      { key: 'canvas', title: '无限画布', desc: '多节点编排与协作', path: '/creation/recent', tone: 'violet', icon: ICON_CANVAS },
      { key: 'replica', title: '爆款复刻', desc: '丢视频 → 拆变量 → 确认生成', skill: '/limao-replica', tone: 'amber', icon: ICON_REPLICA },
    ];

    const AGENT_TOOLS = [
      {
        name: 'limao_generate_image',
        desc: '从提示词生成图片，支持参考图，返回 URL 和 taskId。',
        params: 'prompt（必填）、model、ratio、resolution、refs、source',
        example: '生成一只白色萨摩耶幼犬，参考这张图，1:1，2k',
      },
      {
        name: 'limao_generate_video',
        desc: '从提示词生成视频，支持参考图、参考视频、首尾帧和音频；type=image 也能出图。',
        params: 'prompt、type、model、ratio、resolution、duration、refs、referenceVideo、firstFrame、lastFrame、audio、source',
        example: '用首帧这张图生成 5 秒视频',
      },
      {
        name: 'limao_account',
        desc: '查询账号昵称和积分余额。',
        params: '无',
        example: '我还有多少积分',
      },
      {
        name: 'limao_estimate',
        desc: '预估生成要消耗多少积分；生成前先调用。',
        params: 'type、model、ratio、resolution、duration、count、quality、refs',
        example: '用这个模型生成 5 秒视频要多少积分',
      },
      {
        name: 'limao_models',
        desc: '查看图片/视频模型及可用参数。',
        params: 'type（image/video）',
        example: '看看图片模型和比例',
      },
      {
        name: 'limao_video_frames',
        desc: '抽取视频关键帧，用于爆款复刻拆解。',
        params: 'video（路径/URL）、count、times',
        example: '把这个爆款视频拆成关键帧',
      },
      {
        name: 'limao_task',
        desc: '查询生成任务状态；超时/生成中不要重复提交。',
        params: 'taskId',
        example: '查一下这个任务好了没',
      },
      {
        name: 'limao_history',
        desc: '查看图片/视频生成历史。',
        params: 'type（image/video）、page、limit、source',
        example: '看看我最近的图片生成记录',
      },
      {
        name: 'limao_edit',
        desc: '图片/视频编辑：画质增强、擦字幕、去水印、画面裁剪。',
        params: 'action、asset、assetType、prompt、config、inputDuration',
        example: '把这张图做画质增强',
      },
      {
        name: 'limao_image_style',
        desc: '图片商业工具：穿搭、改款、商品使用、换脸、人脸融合、人物入景。',
        params: 'action、refs、prompt、model、ratio、resolution',
        example: '给这张模特图换一套衣服',
      },
    ];

    class PanelBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(error) {
        return { error };
      }
      componentDidCatch(error, info) {
        console.error('dsh-laimao-site panel crashed', error, info);
      }
      render() {
        if (this.state.error) {
          const detail = (this.state.error && (this.state.error.stack || this.state.error.message)) || String(this.state.error);
          return h('div', {
            style: {
              padding: '20px',
              fontFamily: 'monospace',
              fontSize: '12px',
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
              color: 'var(--dsw-alias-state-error-primary)',
            },
          }, '狸猫AI 面板渲染失败：\n', String(detail));
        }
        return this.props.children;
      }
    }

    function makePanel(ctx) {
      return function LimaoSitePanel() {
        useLocaleVersion(ctx);
        const L = isZh(ctx) ? TEXT.zh : TEXT.en;

        const [categories, setCategories] = useState([]);
        const [activeCategory, setActiveCategory] = useState('');
        const [works, setWorks] = useState([]);
        const [feedPage, setFeedPage] = useState(1);
        const [feedTotalPage, setFeedTotalPage] = useState(1);
        const [feedTotal, setFeedTotal] = useState(0);
        const [feedLoading, setFeedLoading] = useState(true);
        const [feedError, setFeedError] = useState('');
        const [moreLoading, setMoreLoading] = useState(false);
        const [moreError, setMoreError] = useState('');
        const [playing, setPlaying] = useState(null);
        const [reloadKey, setReloadKey] = useState(0);
        const [account, setAccount] = useState(() => readCachedAccount());
        const [connected, setConnected] = useState(() => Boolean(readCachedAccount()));
        const [latestVersion, setLatestVersion] = useState('');
        const [updateDismissed, setUpdateDismissed] = useState(false);
        const [loginOpen, setLoginOpen] = useState(false);
        const [loginTab, setLoginTab] = useState('sms');
        const [loginError, setLoginError] = useState('');
        const [wechatQr, setWechatQr] = useState(null);
        const [wechatLoading, setWechatLoading] = useState(false);
        const [wechatBind, setWechatBind] = useState(null);
        const [bindPhone, setBindPhone] = useState('');
        const [bindCode, setBindCode] = useState('');
        const [bindSending, setBindSending] = useState(false);
        const [bindCountdown, setBindCountdown] = useState(0);
        const [smsPhone, setSmsPhone] = useState('');
        const [smsCode, setSmsCode] = useState('');
        const [smsSending, setSmsSending] = useState(false);
        const [smsSubmitting, setSmsSubmitting] = useState(false);
        const [smsCountdown, setSmsCountdown] = useState(0);
        const [passwordPhone, setPasswordPhone] = useState('');
        const [passwordValue, setPasswordValue] = useState('');
        const [passwordSaving, setPasswordSaving] = useState(false);
        const [qrReload, setQrReload] = useState(0);
        const [manualToken, setManualToken] = useState('');
        const [manualSaving, setManualSaving] = useState(false);
        const [localTasks, setLocalTasks] = useState([]);
        const [promoCopied, setPromoCopied] = useState(false);
                        
        const moreAbort = useRef(null);

        useEffect(() => {
          let alive = true;
          const loadTasks = async () => {
            try {
              const response = await fetch('/dsh-laimao/tasks?limit=20', { headers: { Accept: 'application/json' }, cache: 'no-store' });
              if (!response.ok) return;
              const payload = await response.json();
              if (alive) setLocalTasks(Array.isArray(payload.tasks) ? payload.tasks : []);
            } catch (error) {
              /* local task feed is optional */
            }
          };
          loadTasks();
          const timer = setInterval(loadTasks, 5000);
          return () => {
            alive = false;
            clearInterval(timer);
          };
        }, []);

        useEffect(() => {
          const controller = new AbortController();
          fetchJson(`${API}/tv-categories/active`, controller.signal)
            .then((list) => {
              if (controller.signal.aborted) return;
              setCategories(Array.isArray(list) ? list : []);
            })
            .catch(() => {
              /* The feed still works without category tabs. */
            });
          return () => controller.abort();
        }, [reloadKey]);

        useEffect(() => {
          if (moreAbort.current) {
            moreAbort.current.abort();
            moreAbort.current = null;
          }
          const controller = new AbortController();
          setFeedLoading(true);
          setFeedError('');
          setMoreError('');
          setMoreLoading(false);
          setWorks([]);
          setFeedPage(1);
          fetchJson(feedUrl(activeCategory, 1), controller.signal)
            .then((data) => {
              if (controller.signal.aborted) return;
              const list = (data && Array.isArray(data.list)) ? data.list : [];
              setWorks(list);
              setFeedPage(1);
              setFeedTotalPage((data && data.totalPage) || 1);
              setFeedTotal((data && data.totalCount) || 0);
            })
            .catch((error) => {
              if (controller.signal.aborted || error.name === 'AbortError') return;
              setFeedError(error.message || L.loadError);
            })
            .finally(() => {
              if (!controller.signal.aborted) setFeedLoading(false);
            });
          return () => controller.abort();
        }, [activeCategory, reloadKey]);

        useEffect(() => () => {
          if (moreAbort.current) moreAbort.current.abort();
        }, []);

        useEffect(() => {
          if (!playing) return undefined;
          const onKeyDown = (event) => {
            if (event.key === 'Escape') setPlaying(null);
          };
          window.addEventListener('keydown', onKeyDown);
          return () => window.removeEventListener('keydown', onKeyDown);
        }, [playing]);

        function loadMore() {
          if (moreLoading || moreAbort.current || feedPage >= feedTotalPage) return;
          const controller = new AbortController();
          moreAbort.current = controller;
          setMoreLoading(true);
          setMoreError('');
          fetchJson(feedUrl(activeCategory, feedPage + 1), controller.signal)
            .then((data) => {
              if (controller.signal.aborted) return;
              setWorks((previous) => {
                const seen = new Set(previous.map((work) => work.id));
                const incoming = (data && Array.isArray(data.list)) ? data.list : [];
                return previous.concat(incoming.filter((work) => !seen.has(work.id)));
              });
              setFeedPage(feedPage + 1);
              setFeedTotalPage((data && data.totalPage) || feedTotalPage);
            })
            .catch((error) => {
              if (controller.signal.aborted || error.name === 'AbortError') return;
              setMoreError(error.message || L.loadError);
            })
            .finally(() => {
              if (moreAbort.current === controller) moreAbort.current = null;
              if (!controller.signal.aborted) setMoreLoading(false);
            });
        }


        const credentialApi = () => {
          try {
            return ctx.remote && ctx.remote.credentials ? ctx.remote.credentials : null;
          } catch (error) {
            return null;
          }
        };

        useEffect(() => {
          let active = true;
          let retry = 0;
          let timer = 0;
          const restore = () => {
            const creds = credentialApi();
            if (!creds) return;
            creds.describe([CRED_REF]).then((result) => {
              if (!active) return;
              const info = result && result[CRED_REF];
              if (info && typeof info.configured === 'boolean') {
                if (info.configured) {
                  setConnected(true);
                } else if (!readCachedAccount()) {
                  setConnected(false);
                }
                return;
              }
              if (retry < 3) {
                retry += 1;
                timer = setTimeout(restore, 800);
              }
            }).catch(() => {
              if (!active) return;
              if (retry < 3) {
                retry += 1;
                timer = setTimeout(restore, 800);
              }
            });
          };
          restore();
          return () => {
            active = false;
            clearTimeout(timer);
          };
        }, []);

        useEffect(() => {
          let active = true;
          fetch('https://registry.npmjs.org/dsh-laimao-site/latest', { headers: { Accept: 'application/json' } })
            .then((response) => response.json())
            .then((data) => {
              if (active && data && data.version) setLatestVersion(String(data.version));
            })
            .catch(() => {});
          return () => { active = false; };
        }, []);

        useEffect(() => {
          if (!loginOpen || loginTab !== 'wechat') return undefined;
          let active = true;
          setWechatLoading(true);
          setLoginError('');
          setWechatQr(null);
          fetchJson(`${API}/wechat-login-url`)
            .then((data) => {
              if (active) setWechatQr({ url: data.authorizeUrl, state: data.state });
            })
            .catch((error) => {
              if (active) setLoginError(error.message || '二维码加载失败');
            })
            .finally(() => {
              if (active) setWechatLoading(false);
            });
          return () => { active = false; };
        }, [loginOpen, loginTab, qrReload]);

        useEffect(() => {
          if (!loginOpen || loginTab !== 'wechat' || !wechatQr || wechatBind) return undefined;
          let active = true;
          const timer = setInterval(async () => {
            try {
              const response = await fetch(`${API}/wechat-login-token?state=${encodeURIComponent(wechatQr.state)}`, {
                headers: { Accept: 'application/json' },
              });
              const payload = await response.json();
              if (!active || !payload || payload.code !== '0' || !payload.data) return;
              const data = payload.data;
              if (data.token) {
                try {
                  await finishLogin(data.token, accountOf(data));
                } catch (error) {
                  if (active) setLoginError(error.message || '登录失败');
                }
              } else if (data.phoneBindRequired) {
                setWechatBind({
                  state: wechatQr.state,
                  nickname: (data.appUser && data.appUser.wechatNickname) || '',
                });
              }
            } catch (error) {
              /* keep polling */
            }
          }, 150);
          const expire = setTimeout(() => {
            if (active) setLoginError('二维码已过期，请刷新');
          }, 120000);
          return () => {
            active = false;
            clearInterval(timer);
            clearTimeout(expire);
          };
        }, [loginOpen, loginTab, wechatQr, wechatBind]);

        useEffect(() => {
          if (smsCountdown <= 0) return undefined;
          const timer = setTimeout(() => setSmsCountdown((value) => value - 1), 1000);
          return () => clearTimeout(timer);
        }, [smsCountdown]);

        useEffect(() => {
          if (bindCountdown <= 0) return undefined;
          const timer = setTimeout(() => setBindCountdown((value) => value - 1), 1000);
          return () => clearTimeout(timer);
        }, [bindCountdown]);

        function closeLogin() {
          setLoginOpen(false);
          setLoginTab('wechat');
          setLoginError('');
          setWechatQr(null);
          setWechatBind(null);
          setBindPhone('');
          setBindCode('');
          setSmsPhone('');
          setSmsCode('');
          setSmsCountdown(0);
          setBindCountdown(0);
        }

        async function finishLogin(token, profile) {
          const creds = credentialApi();
          if (!creds) throw new Error('Harness 凭证服务不可用');
          await creds.set(CRED_REF, token);
          const detailed = await readProfile(token);
          const next = {
            name: (detailed && detailed.name) || (profile && profile.name) || '',
            points: detailed && detailed.points != null ? detailed.points : (profile ? profile.points : null),
          };
          try {
            window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
          } catch (error) {
            /* ignore */
          }
          setAccount(next);
          setConnected(true);
          closeLogin();
        }

        async function logout() {
          const creds = credentialApi();
          try {
            if (creds) await creds.unset(CRED_REF);
          } catch (error) {
            /* ignore */
          }
          try {
            window.localStorage.removeItem(PROFILE_KEY);
          } catch (error) {
            /* ignore */
          }
          setConnected(false);
          setAccount(null);
        }

        async function sendCode(phone, scene, setSending, setCountdown) {
          if (!PHONE_RE.test(phone)) {
            setLoginError('请输入正确的手机号');
            return;
          }
          setLoginError('');
          setSending(true);
          try {
            await postJson(SMS_ENDPOINT, { phone, scene });
            setCountdown(60);
          } catch (error) {
            setLoginError(error.message || '验证码发送失败');
          } finally {
            setSending(false);
          }
        }

        async function submitSmsLogin() {
          setLoginError('');
          setSmsSubmitting(true);
          try {
            const data = await postJson(`${API}/sms-login`, { phone: smsPhone, code: smsCode, source: REGISTER_SOURCE });
            await finishLogin(data.token, accountOf(data));
          } catch (error) {
            setLoginError(error.message || '登录失败');
          } finally {
            setSmsSubmitting(false);
          }
        }

        async function submitManualToken() {
          const token = manualToken.trim();
          if (!token) {
            setLoginError('请粘贴登录凭证');
            return;
          }
          setLoginError('');
          setManualSaving(true);
          try {
            await readProfile(token);
            await finishLogin(token, null);
          } catch (error) {
            setLoginError(error.message || '凭证无效');
          } finally {
            setManualSaving(false);
          }
        }

        async function submitPasswordLogin() {
          if (!PHONE_RE.test(passwordPhone)) {
            setLoginError('请输入正确的手机号');
            return;
          }
          if (!passwordValue) {
            setLoginError('请输入密码');
            return;
          }
          setLoginError('');
          setPasswordSaving(true);
          try {
            const data = await postJson(`${API}/login`, { phone: passwordPhone, password: passwordValue, type: 'phone' });
            await finishLogin(data.token, accountOf(data));
          } catch (error) {
            setLoginError(error.message || '登录失败');
          } finally {
            setPasswordSaving(false);
          }
        }

        async function submitBind() {
          if (!wechatBind) return;
          setLoginError('');
          setBindSending(true);
          try {
            const data = await postJson(`${API}/wechat-bind-phone`, {
              state: wechatBind.state,
              phone: bindPhone,
              code: bindCode,
            });
            await finishLogin(data.token, accountOf(data));
          } catch (error) {
            setLoginError(error.message || '绑定失败');
          } finally {
            setBindSending(false);
          }
        }

        const wechatView = h('div', { className: 'li-login-body' }, [
          wechatLoading ? h('p', { key: 'loading', className: 'li-login-hint' }, '正在加载二维码…') : null,
          wechatQr ? h('div', { key: 'qr', className: 'li-qr-wrap' }, [
            h('button', {
              key: 'open',
              type: 'button',
              className: 'li-btn li-btn-primary',
              onClick: () => {
                try {
                  ctx.sidebarRight.openTab('browser', { params: { url: wechatQr.url } });
                  setLoginError('');
                } catch (error) {
                  setLoginError(error.message || '打开内置浏览器失败');
                }
              },
            }, '在内置浏览器打开二维码'),
            h('p', { key: 'tip', className: 'li-login-hint' }, '在右侧内置浏览器里用微信扫码；保持面板打开，登录后自动同步。'),
          ]) : null,
          h('p', { key: 'hint', className: 'li-login-hint' }, '用微信扫码，扫码后保持面板打开，正在自动同步…'),
          wechatQr ? h('button', {
            key: 'refresh',
            type: 'button',
            className: 'li-account-link',
            onClick: () => setQrReload((value) => value + 1),
          }, '刷新二维码') : null,
          h('p', { key: 'sync', className: 'li-login-hint' }, '微信二维码必须在微信页面里生成；点上方按钮在右侧内置浏览器打开真实二维码页。未同步时用「手机号」或「手动凭证」。'),
        ]);

        const bindView = h('div', { className: 'li-login-body' }, [
          h('p', { key: 'hint', className: 'li-login-hint' }, `${wechatBind && wechatBind.nickname ? `${wechatBind.nickname}，` : ''}该微信还没有绑定手机号`),
          h('input', {
            key: 'phone',
            className: 'li-input',
            placeholder: '手机号',
            value: bindPhone,
            maxLength: 11,
            onChange: (event) => setBindPhone(event.target.value.trim()),
          }),
          h('div', { key: 'code', className: 'li-code-row' }, [
            h('input', {
              key: 'code',
              className: 'li-input',
              placeholder: '验证码',
              value: bindCode,
              maxLength: 6,
              onChange: (event) => setBindCode(event.target.value.trim()),
            }),
            h('button', {
              key: 'send',
              type: 'button',
              className: 'li-code-btn',
              disabled: bindSending || bindCountdown > 0,
              onClick: () => sendCode(bindPhone, 'bind_phone', setBindSending, setBindCountdown),
            }, bindCountdown > 0 ? `${bindCountdown}s` : (bindSending ? '发送中' : '获取验证码')),
          ]),
          h('button', {
            key: 'submit',
            type: 'button',
            className: 'li-btn li-btn-primary li-login-submit',
            disabled: bindSending,
            onClick: submitBind,
          }, bindSending ? '绑定中…' : '绑定并登录'),
        ]);

        const smsView = h('div', { className: 'li-login-body' }, [
          h('input', {
            key: 'phone',
            className: 'li-input',
            placeholder: '手机号',
            value: smsPhone,
            maxLength: 11,
            onChange: (event) => setSmsPhone(event.target.value.trim()),
          }),
          h('div', { key: 'code', className: 'li-code-row' }, [
            h('input', {
              key: 'code',
              className: 'li-input',
              placeholder: '验证码',
              value: smsCode,
              maxLength: 6,
              onChange: (event) => setSmsCode(event.target.value.trim()),
            }),
            h('button', {
              key: 'send',
              type: 'button',
              className: 'li-code-btn',
              disabled: smsSending || smsCountdown > 0,
              onClick: () => sendCode(smsPhone, 'login', setSmsSending, setSmsCountdown),
            }, smsCountdown > 0 ? `${smsCountdown}s` : (smsSending ? '发送中' : '获取验证码')),
          ]),
          h('button', {
            key: 'submit',
            type: 'button',
            className: 'li-btn li-btn-primary li-login-submit',
            disabled: smsSubmitting,
            onClick: submitSmsLogin,
          }, smsSubmitting ? '登录中…' : '登录'),
          h('p', { key: 'hint', className: 'li-login-hint' }, '登录后 token 只保存在 Harness 凭证服务，不会进入对话。'),
        ]);

        const passwordView = h('div', { className: 'li-login-body' }, [
          h('input', {
            key: 'phone',
            className: 'li-input',
            placeholder: '手机号',
            value: passwordPhone,
            maxLength: 11,
            onChange: (event) => setPasswordPhone(event.target.value.trim()),
          }),
          h('input', {
            key: 'password',
            className: 'li-input',
            type: 'password',
            placeholder: '登录密码',
            value: passwordValue,
            onChange: (event) => setPasswordValue(event.target.value),
          }),
          h('button', {
            key: 'submit',
            type: 'button',
            className: 'li-btn li-btn-primary li-login-submit',
            disabled: passwordSaving,
            onClick: submitPasswordLogin,
          }, passwordSaving ? '登录中…' : '登录'),
          h('p', { key: 'hint', className: 'li-login-hint' }, '使用站内手机号 + 密码登录。'),
        ]);

        const tokenView = h('div', { className: 'li-login-body' }, [
          h('p', { key: 'hint', className: 'li-login-hint' }, '扫码会在浏览器里完成站内登录，面板可能拿不到一次性 token；拿不到时用手机号，或从站内复制 user_token 粘到这里。'),
          h('p', { key: 'where', className: 'li-login-hint' }, '打开 limaoai.tv 登录 → F12 → Application → Local Storage → https://limaoai.tv → 复制 user_token'),
          h('textarea', {
            key: 'token',
            className: 'li-input li-token-input',
            rows: 4,
            placeholder: '粘贴 user_token',
            value: manualToken,
            onChange: (event) => setManualToken(event.target.value.trim()),
          }),
          h('button', {
            key: 'save',
            type: 'button',
            className: 'li-btn li-btn-primary li-login-submit',
            disabled: manualSaving,
            onClick: submitManualToken,
          }, manualSaving ? '保存中…' : '保存凭证'),
        ]);

        const accountStrip = h('div', { className: 'li-account', key: 'account' }, connected
          ? [
              h('span', { key: 'status', className: 'li-account-status' }, account && account.name
                ? `已连接 · ${account.name}${account.points != null ? ` · ${account.points} 积分` : ''}`
                : '已连接狸猫AI账号'),
              h('button', { key: 'logout', type: 'button', className: 'li-account-link', onClick: logout }, '退出'),
            ]
          : [
              h('span', { key: 'hint', className: 'li-account-status' }, '连接后可查看账号与积分'),
              h('button', { key: 'connect', type: 'button', className: 'li-btn li-btn-primary', onClick: () => setLoginOpen(true) }, '连接狸猫AI'),
            ]);

        const creationTools = h('section', { className: 'li-section', key: 'create' }, [
          h('div', { className: 'li-section-head', key: 'head' }, h('div', null, [
            h('h2', { key: 'title' }, '开始创作'),
            h('p', { className: 'li-section-sub', key: 'sub' }, '图片 / 视频 / 画布在整站打开；爆款复刻在对话里启动'),
          ])),
          h('div', { className: 'li-tool-grid', key: 'grid' },
            TOOLS.map((tool) => h('button', {
              key: tool.key,
              type: 'button',
              className: `li-tool-card li-tool-${tool.tone}`,
              onClick: () => (tool.skill ? openSkill(tool.skill) : openFeature(tool.path)),
            }, [
              h('span', { key: 'icon', className: 'li-tool-icon' }, tool.icon),
              h('span', { key: 'title', className: 'li-tool-title' }, tool.title),
              h('span', { key: 'desc', className: 'li-tool-desc' }, tool.desc),
              h('span', { key: 'arrow', className: 'li-tool-arrow' }, ICON_ARROW),
            ]))),
        ]);

        const agentTools = h('section', { className: 'li-section', key: 'agent' }, [
          h('div', { className: 'li-section-head', key: 'head' }, h('div', null, [
            h('h2', { key: 'title' }, '工具'),
            h('p', { className: 'li-section-sub', key: 'sub' }, '狸猫AI 插件注册给 agent 的生成工具'),
          ])),
          h('div', { className: 'li-agent-tools', key: 'cards' },
            AGENT_TOOLS.map((tool) => h('div', { key: tool.name, className: 'li-agent-tool' }, [
              h('div', { key: 'top', className: 'li-agent-tool-top' }, [
                h('span', { key: 'name', className: 'li-agent-tool-name' }, tool.name),
                h('span', { key: 'badge', className: 'li-agent-tool-badge' }, connected ? '账号已连接' : '需连接账号'),
              ]),
              h('p', { key: 'desc', className: 'li-agent-tool-desc' }, tool.desc),
              h('p', { key: 'params', className: 'li-agent-tool-param' }, `参数：${tool.params}`),
              h('p', { key: 'example', className: 'li-agent-tool-param' }, `示例：${tool.example}`),
            ]))),
        ]);

        const updateBanner = latestVersion && isNewerVersion(latestVersion, PLUGIN_VERSION) && !updateDismissed
          ? h('div', { className: 'li-update-banner', key: 'update' }, [
              h('div', { className: 'li-update-text', key: 'text' }, [
                h('strong', { key: 'version' }, `发现新版本 ${latestVersion}`),
                h('span', { key: 'current' }, `（当前 ${PLUGIN_VERSION}）`),
                h('span', { key: 'how', className: 'li-update-how' }, '更新：插件 → 已安装 → dsh-laimao-site → 版本'),
              ]),
              h('button', {
                key: 'go',
                type: 'button',
                className: 'li-btn li-btn-primary',
                onClick: () => {
                  try {
                    const layout = ctx.get('layout');
                    if (layout && typeof layout.selectPanel === 'function') layout.selectPanel('plugins');
                  } catch (error) {
                    /* banner hint covers the manual path */
                  }
                },
              }, '去更新'),
              h('button', {
                key: 'dismiss',
                type: 'button',
                className: 'li-account-link',
                onClick: () => setUpdateDismissed(true),
              }, '忽略'),
            ])
          : null;

        const recentTasks = h('section', { className: 'li-section', key: 'tasks' }, [
          h('div', { className: 'li-section-head', key: 'head' }, h('div', null, [
            h('h2', { key: 'title' }, '最近任务'),
            h('p', { className: 'li-section-sub', key: 'sub' }, '插件提交的生成任务，最多 20 条'),
          ])),
          localTasks.length
            ? h('div', { className: 'li-task-list', key: 'list' }, localTasks.map((task) => h('div', {
                key: task.taskId || `${task.createdAt || ''}-${task.prompt || ''}`,
                className: 'li-task-row',
              }, [
                h('span', { key: 'status', className: 'li-task-status' }, task.status === 'succeeded' ? '完成' : task.status === 'failed' ? '失败' : task.status === 'expired' ? '过期' : '生成中'),
                h('span', { key: 'model', className: 'li-task-model' }, task.modelName || task.type || ''),
                h('span', { key: 'prompt', className: 'li-task-prompt', title: task.prompt || '' }, task.prompt || ''),
                task.url ? h('a', { key: 'url', className: 'li-task-link', href: task.url, target: '_blank', rel: 'noopener noreferrer' }, '打开') : null,
              ])))
            : h('p', { className: 'li-task-empty', key: 'empty' }, '还没有任务；生成图片或视频后会出现在这里。'),
        ]);

        const copyPromo = () => {
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(PROMO_CODE).then(() => {
                setPromoCopied(true);
                setTimeout(() => setPromoCopied(false), 2000);
              }).catch(() => {});
            }
          } catch (error) {
            /* clipboard is optional */
          }
        };

        const promoSection = h('section', { className: 'li-promo', key: 'promo' }, [
          h('div', { className: 'li-promo-text', key: 'text' }, [
            h('strong', { key: 'title' }, isZh(ctx) ? '充值优惠' : 'Recharge bonus'),
            h('span', { key: 'desc' }, isZh(ctx) ? '充值积分时填写优惠码，可额外获赠积分（以站内规则为准）' : 'Use this code when recharging to get bonus points (subject to LiMao rules)'),
          ]),
          h('div', { className: 'li-promo-actions', key: 'actions' }, [
            h('code', { key: 'code', className: 'li-promo-code' }, PROMO_CODE),
            h('button', { key: 'copy', type: 'button', className: 'li-btn', onClick: copyPromo }, promoCopied ? (isZh(ctx) ? '已复制' : 'Copied') : (isZh(ctx) ? '复制' : 'Copy')),
            h('button', { key: 'go', type: 'button', className: 'li-btn li-btn-primary', onClick: () => openFeature('/purchase-points') }, isZh(ctx) ? '去充值' : 'Recharge'),
          ]),
        ]);

        const toolsView = h('div', { className: 'li-tools-page' }, [
          updateBanner,
          accountStrip,
          promoSection,
          h('section', { className: 'li-section', key: 'site' }, [
            h('button', {
              key: 'open',
              type: 'button',
              className: 'li-site-entry',
              onClick: () => openSite(),
            }, [
              h('span', { key: 'title', className: 'li-site-entry-title' }, '狸猫AI 整站'),
              h('span', { key: 'desc', className: 'li-site-entry-desc' }, '在右侧内置浏览器打开全部站内功能'),
              h('span', { key: 'arrow', className: 'li-site-entry-arrow' }, ICON_ARROW),
            ]),
          ]),
          creationTools,
          recentTasks,
          agentTools,
          h('p', { key: 'hint', className: 'li-login-hint' }, '在对话里直接说「生成一张…」或「生成一条…视频」，助手会调用对应工具；结果以工具卡片返回，taskId 可在卡片里查看。'),
          h('button', {
            key: 'tv',
            type: 'button',
            className: 'li-account-link',
            onClick: () => openFeature('/creation/home'),
          }, '在整站看 LiMaoTV →'),
        ]);

        const loginModal = loginOpen ? h('div', {
          key: 'login',
          className: 'li-login-overlay',
          role: 'presentation',
          onClick: closeLogin,
        }, h('div', {
          className: 'li-login-box',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': '连接狸猫AI账号',
          onClick: (event) => event.stopPropagation(),
        }, [
          h('button', {
            key: 'close',
            type: 'button',
            className: 'li-modal-close li-login-close',
            onClick: closeLogin,
            'aria-label': L.close,
          }, ICON_CLOSE),
          h('h3', { key: 'title', className: 'li-login-title' }, '连接狸猫AI账号'),
          h('div', { key: 'tabs', className: 'li-login-tabs' }, [
            h('button', {
              key: 'sms',
              type: 'button',
              className: `li-login-tab${loginTab === 'sms' ? ' is-active' : ''}`,
              onClick: () => setLoginTab('sms'),
            }, '手机号'),
            h('button', {
              key: 'password',
              type: 'button',
              className: `li-login-tab${loginTab === 'password' ? ' is-active' : ''}`,
              onClick: () => setLoginTab('password'),
            }, '密码登录'),
            h('button', {
              key: 'token',
              type: 'button',
              className: `li-login-tab${loginTab === 'token' ? ' is-active' : ''}`,
              onClick: () => setLoginTab('token'),
            }, '手动凭证'),
          ]),
          loginError ? h('p', { key: 'error', className: 'li-login-error' }, loginError) : null,
          loginTab === 'sms' ? smsView : loginTab === 'password' ? passwordView : tokenView,
        ])) : null;

        // 跳转官网时带上来源，站内注册（短信验证码首次登录）时上报
        const withRegisterSource = (url) => `${url}${url.includes('?') ? '&' : '?'}from=${WEB_REGISTER_SOURCE}`;

        const openSite = () => {
          const url = withRegisterSource(SITE);
          try {
            ctx.sidebarRight.openTab('browser', { params: { url } });
          } catch (error) {
            window.open(url, '_blank', 'noopener,noreferrer');
          }
        };

        const openFeature = (path) => {
          const url = withRegisterSource(SITE + path);
          try {
            ctx.sidebarRight.openTab('browser', { params: { url } });
          } catch (error) {
            window.open(url, '_blank', 'noopener,noreferrer');
          }
        };

        const openSkill = (command) => {
          const ui = ctx.get('uiWorkspace');
          if (ui && typeof ui.startSession === 'function') {
            ui.startSession(undefined, { prompt: command, whenDraftExists: 'append' });
            return;
          }
          const layout = ctx.get('layout');
          if (layout && typeof layout.selectPanel === 'function') layout.selectPanel('conversation');
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(command);
          } catch (error) {
            /* clipboard is optional */
          }
        };

        const tabs = useMemo(() => {
          const list = [{ id: '', name: L.discover }];
          categories.forEach((category) => list.push({ id: category.id, name: category.name }));
          return list;
        }, [categories, L]);

        return h('div', { className: 'li-page' }, [
          h('style', { key: 'style' }, styles),
          h('div', { className: 'li-scroll', key: 'tools' },
            h('div', { className: 'li-inner' }, [toolsView])),

          loginModal,

          playing
            ? h('div', {
                key: 'modal',
                className: 'li-modal',
                role: 'presentation',
                onClick: () => setPlaying(null),
              }, h('div', {
                className: 'li-modal-box',
                role: 'dialog',
                'aria-modal': 'true',
                'aria-label': playing.title || 'LiMaoTV',
                onClick: (event) => event.stopPropagation(),
              }, [
                h('button', {
                  key: 'close',
                  type: 'button',
                  className: 'li-modal-close',
                  onClick: () => setPlaying(null),
                  'aria-label': L.close,
                }, ICON_CLOSE),
                h('video', {
                  key: 'video',
                  className: 'li-modal-video',
                  src: videoOf(playing),
                  controls: true,
                  autoPlay: true,
                  playsInline: true,
                }),
                h('div', { key: 'meta', className: 'li-modal-meta' }, [
                  h('span', { key: 'title', className: 'li-modal-title' }, playing.title || 'LiMaoTV'),
                  h('span', { key: 'sub', className: 'li-modal-sub' }, [
                    `@${playing.author || 'LiMao'}`,
                    Array.isArray(playing.categoryNames) && playing.categoryNames.length
                      ? ` · ${playing.categoryNames.join(' / ')}`
                      : '',
                    playing.description ? ` · ${playing.description}` : '',
                  ].join('')),
                ]),
              ]))
            : null,
        ]);
      };
    }

    function SidebarIcon(props) {
      const size = (props && props.size) || 20;
      return h('img', {
        src: CAT_MARK,
        width: size,
        height: size,
        alt: '',
        draggable: false,
        style: {
          display: 'block',
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'contain',
          opacity: props && props.active ? 1 : 0.78,
        },
      });
    }

    return {
      inject: ['slots', 'remote', 'remote.credentials', 'sidebarRight'],
      apply(ctx) {
        const Panel = makePanel(ctx);
        const label = () => (isZh(ctx) ? '狸猫AI' : 'LiMao');

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label,
        }, SidebarIcon));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, () => h(PanelBoundary, null, h(Panel))));

        const openPanel = () => {
          const layout = ctx.get('layout');
          if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(PANEL_ID);
        };

        // Client-owned slash commands: `/狸猫AI` and `/limaoAi` both open the panel.
        // The host command registry only accepts lowercase ASCII names, but client
        // contributions match any typed token, so the Chinese spelling works.
        const COMMAND_NAMES = ['狸猫AI', 'limaoAi'];
        ctx.inject(['commandUi'], (scope) => {
          scope.effect(() => {
            const disposers = [];
            for (const name of COMMAND_NAMES) {
              try {
                disposers.push(scope.commandUi.register({
                  name,
                  label: () => name,
                  description: () => (isZh(ctx) ? '打开狸猫AI' : 'Open LiMao'),
                  available: () => true,
                  ui: { kind: 'action', run: () => openPanel() },
                }));
              } catch (error) {
                console.warn(`dsh-laimao-site: /${name} already registered`, error);
              }
            }
            return () => {
              for (const dispose of disposers) dispose();
            };
          });
        });
      },
    };
  },
});
