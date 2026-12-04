//go:build darwin && cgo

#import <AppKit/AppKit.h>
#import <CoreImage/CoreImage.h>
#import <CoreText/CoreText.h>
#import <ImageIO/ImageIO.h>

char *SCPrepareImage(const char *source, const char *destination, int monochrome) {
  @autoreleasepool {
    NSURL *url = [NSURL fileURLWithPath:[NSString stringWithUTF8String:source]];
    CGImageSourceRef reader = CGImageSourceCreateWithURL((__bridge CFURLRef)url, NULL);
    if (!reader) return strdup("Cannot decode image");
    NSDictionary *properties = CFBridgingRelease(CGImageSourceCopyPropertiesAtIndex(reader, 0, NULL));
    double width = [properties[(NSString *)kCGImagePropertyPixelWidth] doubleValue];
    double height = [properties[(NSString *)kCGImagePropertyPixelHeight] doubleValue];
    if (width <= 0 || height <= 0 || width * height > 16000000) {
      CFRelease(reader); return strdup("Invalid image dimensions or image exceeds 16 megapixels");
    }
    CGImageRef cg = CGImageSourceCreateImageAtIndex(reader, 0, NULL);
    CFRelease(reader);
    if (!cg) return strdup("Cannot decode image pixels");
    CIImage *image = [CIImage imageWithCGImage:cg];
    if (monochrome) {
      // The exact Rec.709 matrix used by Fundfolk's MonochromeImage. Preserve alpha.
      CIFilter *filter = [CIFilter filterWithName:@"CIColorMatrix"];
      [filter setValue:image forKey:kCIInputImageKey];
      CIVector *weights = [CIVector vectorWithX:.2126 Y:.7152 Z:.0722 W:0];
      for (NSString *key in @[@"inputRVector",@"inputGVector",@"inputBVector"]) [filter setValue:weights forKey:key];
      [filter setValue:[CIVector vectorWithX:0 Y:0 Z:0 W:1] forKey:@"inputAVector"];
      // Flutter's ColorFilter matrix operates on encoded RGB values.
      CIContext *context = [CIContext contextWithOptions:@{kCIContextWorkingColorSpace:[NSNull null], kCIContextUseSoftwareRenderer:@YES}];
      CGImageRef filtered = [context createCGImage:filter.outputImage fromRect:image.extent];
      CGImageRelease(cg); cg = filtered;
      if (!cg) return strdup("Cannot apply monochrome treatment");
    }
    NSBitmapImageRep *rep = [[NSBitmapImageRep alloc] initWithCGImage:cg];
    CGImageRelease(cg);
    NSData *data = [rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
    BOOL written = [data writeToFile:[NSString stringWithUTF8String:destination] atomically:YES];
    [rep release];
    return written ? NULL : strdup("Cannot write prepared PNG");
  }
}

char *SCFontInfo(const char *path, int activate) {
  @autoreleasepool {
    NSURL *url = [NSURL fileURLWithPath:[NSString stringWithUTF8String:path]];
    NSArray *descriptors = CFBridgingRelease(CTFontManagerCreateFontDescriptorsFromURL((__bridge CFURLRef)url));
    NSMutableDictionary *result = [NSMutableDictionary dictionary];
    if (!descriptors.count) result[@"error"] = @"No supported font in file";
    else {
      CTFontDescriptorRef descriptor = (__bridge CTFontDescriptorRef)descriptors[0];
      result[@"family"] = CFBridgingRelease(CTFontDescriptorCopyAttribute(descriptor, kCTFontFamilyNameAttribute)) ?: @"";
      result[@"postscriptName"] = CFBridgingRelease(CTFontDescriptorCopyAttribute(descriptor, kCTFontNameAttribute)) ?: @"";
      if (activate) {
        CFErrorRef error = NULL;
        BOOL registered = CTFontManagerRegisterFontsForURL((__bridge CFURLRef)url, kCTFontManagerScopeSession, &error);
        // Existing session registration is already usable.
        if (!registered && error && CFErrorGetCode(error) != kCTFontManagerErrorAlreadyRegistered) {
          result[@"error"] = [(__bridge NSError *)error localizedDescription];
        }
        if (error) CFRelease(error);
        result[@"scope"] = @"login-session";
      }
    }
    NSData *json = [NSJSONSerialization dataWithJSONObject:result options:0 error:NULL];
    return strdup([[[NSString alloc] initWithData:json encoding:NSUTF8StringEncoding] autorelease].UTF8String);
  }
}
