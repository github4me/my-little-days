import Foundation
import CoreGraphics
func path(_ build:(CGMutablePath)->Void)->CGPath {let p=CGMutablePath();build(p);return p}
func outline(_ p:CGPath,_ width:CGFloat)->String {
 let filled=p.copy(strokingWithWidth:width,lineCap:.round,lineJoin:.round,miterLimit:10)
 var d=""
 func pair(_ p:CGPoint)->String {String(format:"%.3f %.3f",Double(p.x),Double(p.y))}
 filled.applyWithBlock { e in
  let e=e.pointee;let p=e.points
  switch e.type {
  case .moveToPoint:d+="M"+pair(p[0])
  case .addLineToPoint:d+="L"+pair(p[0])
  case .addQuadCurveToPoint:d+="Q"+pair(p[0])+" "+pair(p[1])
  case .addCurveToPoint:d+="C"+pair(p[0])+" "+pair(p[1])+" "+pair(p[2])
  case .closeSubpath:d+="Z"
  @unknown default:break
  }
 }
 return "<path d=\"\(d)\"/>"
}
for sleeping in [false,true] {
 let face=path { p in
  p.move(to:CGPoint(x:22,y:-53))
  p.addCurve(to:CGPoint(x:23,y:-39),control1:CGPoint(x:16,y:-53),control2:CGPoint(x:16,y:-39))
  p.addCurve(to:CGPoint(x:52,y:-10),control1:CGPoint(x:26,y:-20),control2:CGPoint(x:40,y:-10))
  p.addCurve(to:CGPoint(x:83,y:-39),control1:CGPoint(x:68,y:-10),control2:CGPoint(x:81,y:-22))
  p.addCurve(to:CGPoint(x:83,y:-54),control1:CGPoint(x:90,y:-39),control2:CGPoint(x:91,y:-54))
  p.addCurve(to:CGPoint(x:54,y:-77),control1:CGPoint(x:79,y:-70),control2:CGPoint(x:67,y:-77))
  p.addCurve(to:CGPoint(x:22,y:-53),control1:CGPoint(x:40,y:-77),control2:CGPoint(x:27,y:-70));p.closeSubpath()
 }
 let hair=path {p in
  p.move(to:CGPoint(x:49,y:-76));p.addCurve(to:CGPoint(x:59,y:-84),control1:CGPoint(x:40,y:-88),control2:CGPoint(x:54,y:-93));p.addCurve(to:CGPoint(x:49,y:-78),control1:CGPoint(x:63,y:-77),control2:CGPoint(x:53,y:-72))
 }
 let mouth=path {p in p.move(to:CGPoint(x:44,y:-31));p.addQuadCurve(to:CGPoint(x:60,y:-31),control:CGPoint(x:52,y:-24))}
 let eyes=path {p in
  for x in [32.0,62.0] {
   if sleeping {p.move(to:CGPoint(x:x,y:-49));p.addQuadCurve(to:CGPoint(x:x+10,y:-49),control:CGPoint(x:x+5,y:-43))}
   else {p.addEllipse(in:CGRect(x:x+3,y:-50,width:4,height:5))}
  }
 }
 let zzz=path {p in
  for (x,y,size) in [(37.0,-67.0,9.0),(49.0,-65.0,7.0),(59.0,-63.0,5.0)] {
   p.move(to:CGPoint(x:x,y:y));p.addLine(to:CGPoint(x:x+size,y:y));p.addLine(to:CGPoint(x:x,y:y+size));p.addLine(to:CGPoint(x:x+size,y:y+size))
  }
 }
 // Center the face (not the former outlying Zzz) in the cap-height band.
 // Explicit per-master margins carry optical alignment into system controls.
 let capHeight = 36.0
 var guides="", groups=""
 for (size,baseline,symbolScale) in [("S",520.0,0.783),("M",1020.0,1.0),("L",1520.0,1.29)] {
  for (name,y) in [("Baseline",baseline),("Capline",baseline-capHeight)] {
   guides+="<line id=\"\(name)-\(size)\" x1=\"0\" x2=\"3300\" y1=\"\(y)\" y2=\"\(y)\" stroke=\"black\"/>"
  }
  for (weight,x,width) in [("Ultralight",500.0,2.4),("Regular",1000.0,4.8),("Black",1500.0,6.8)] {
   for (edge,offset) in [("left",-38.0),("right",38.0)] {
    let margin=x+offset*symbolScale
    guides+="<line id=\"\(edge)-margin-\(weight)-\(size)\" x1=\"\(margin)\" x2=\"\(margin)\" y1=\"\(baseline-120)\" y2=\"\(baseline+40)\" stroke=\"black\"/>"
   }
   let bounds = [face,hair,mouth,eyes].reduce(CGRect.null) { rect,p in
    rect.union(p.copy(strokingWithWidth:width,lineCap:.round,lineJoin:.round,miterLimit:10).boundingBoxOfPath)
   }
   groups+="<g id=\"\(weight)-\(size)\" transform=\"translate(\(x-bounds.midX*symbolScale) \(baseline-capHeight/2-bounds.midY*symbolScale)) scale(\(symbolScale))\" fill=\"black\">"
   for p in [face,hair,mouth,eyes] {groups+=outline(p,width)}
   if sleeping {groups+=outline(zzz,width*0.75)}
   groups+="</g>"
  }
 }
 let name=sleeping ? "BabySleepingCentered" : "BabyAwakeCentered"
 let directory="widgets/Assets.xcassets/\(name).symbolset"
 try FileManager.default.createDirectory(atPath:directory,withIntermediateDirectories:true)
 let svg="<?xml version=\"1.0\" encoding=\"UTF-8\"?><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"3300\" height=\"2200\" viewBox=\"0 0 3300 2200\"><g id=\"Notes\"><text id=\"template-version\">Template v.3.0</text></g><g id=\"Guides\">"+guides+"</g><g id=\"Symbols\">"+groups+"</g></svg>\n"
 try svg.write(toFile:directory+"/\(name).svg",atomically:true,encoding:.utf8)
 let contents = ["info":["author":"xcode","version":1],"symbols":[["filename":"\(name).svg","idiom":"universal"]]] as [String:Any]
 try JSONSerialization.data(withJSONObject:contents,options:[.prettyPrinted,.sortedKeys]).write(to:URL(fileURLWithPath:directory+"/Contents.json"))
}
