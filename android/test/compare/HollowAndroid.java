import java.io.*;
import java.util.zip.*;
import jdk.internal.org.objectweb.asm.*;

/** android.jar only holds methods that throw: makes a copy where they do nothing and return 0 or null. HollowAndroid <android.jar> <copy.jar> */
public class HollowAndroid {

  public static void main(String[] a) throws Exception {
    ZipFile z = new ZipFile(a[0]);
    ZipOutputStream o = new ZipOutputStream(new FileOutputStream(a[1]));
    for (var e : java.util.Collections.list(z.entries())) {
      if (
        !e.getName().endsWith(".class") || e.getName().startsWith("java/") || e.getName().startsWith("org/json")
      ) continue;
      byte[] b = z.getInputStream(e).readAllBytes();
      ClassReader r = new ClassReader(b);
      ClassWriter w = new ClassWriter(0);
      r.accept(
        new ClassVisitor(Opcodes.ASM8, w) {
          String sup;

          public void visit(int v, int ac, String n, String s, String su, String[] i) {
            sup = su;
            super.visit(v, ac & ~Opcodes.ACC_FINAL, n, s, su, i);
          }

          public MethodVisitor visitMethod(int ac, String n, String d, String s, String[] x) {
            MethodVisitor m = super.visitMethod(
              n.equals("<init>")
                ? (ac & ~(Opcodes.ACC_PRIVATE | Opcodes.ACC_PROTECTED)) | Opcodes.ACC_PUBLIC
                : ac & ~Opcodes.ACC_FINAL,
              n,
              d,
              s,
              x
            );
            if ((ac & (Opcodes.ACC_ABSTRACT | Opcodes.ACC_NATIVE)) != 0) return m;
            return new MethodVisitor(Opcodes.ASM8) {
              public void visitCode() {}

              public void visitEnd() {
                m.visitCode();
                if (
                  n.equals("<init>") && sup != null && (sup.equals("java/lang/Object") || sup.startsWith("android/"))
                ) {
                  m.visitVarInsn(Opcodes.ALOAD, 0);
                  boolean cw =
                    sup.equals("android/content/ContextWrapper") || sup.equals("android/view/ContextThemeWrapper");
                  if (cw) m.visitInsn(Opcodes.ACONST_NULL);
                  m.visitMethodInsn(
                    Opcodes.INVOKESPECIAL,
                    sup,
                    "<init>",
                    cw ? "(Landroid/content/Context;)V" : "()V",
                    false
                  );
                }
                Type t = Type.getReturnType(d);
                switch (t.getSort()) {
                  case Type.VOID:
                    m.visitInsn(Opcodes.RETURN);
                    break;
                  case Type.LONG:
                    m.visitInsn(Opcodes.LCONST_0);
                    m.visitInsn(Opcodes.LRETURN);
                    break;
                  case Type.DOUBLE:
                    m.visitInsn(Opcodes.DCONST_0);
                    m.visitInsn(Opcodes.DRETURN);
                    break;
                  case Type.FLOAT:
                    m.visitInsn(Opcodes.FCONST_0);
                    m.visitInsn(Opcodes.FRETURN);
                    break;
                  case Type.ARRAY:
                  case Type.OBJECT:
                    m.visitInsn(Opcodes.ACONST_NULL);
                    m.visitInsn(Opcodes.ARETURN);
                    break;
                  default:
                    m.visitInsn(Opcodes.ICONST_0);
                    m.visitInsn(Opcodes.IRETURN);
                }
                m.visitMaxs(4, Type.getArgumentsAndReturnSizes(d) >> 2);
                m.visitEnd();
              }
            };
          }
        },
        ClassReader.SKIP_DEBUG | ClassReader.SKIP_FRAMES
      );
      o.putNextEntry(new ZipEntry(e.getName()));
      o.write(w.toByteArray());
      o.closeEntry();
    }
    o.close();
  }
}
