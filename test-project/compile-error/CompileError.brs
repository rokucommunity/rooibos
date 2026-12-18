' Only built by bsconfig.compile-error.json. The bsc diagnostic is suppressed so the package still
' builds, but the device rejects it with "Return must return a value. (compile error &ha9)", so the
' package never launches and the CLI must fail the run instead of waiting forever.
function rooibosCompileErrorFixture() as integer
    ' bs:disable-next-line
    return
end function
