function gf_phase_portrait(input, output)
% Phase portrait of a linear system
v = jsondecode(fileread(input));
[fig, ax] = gf_axes();
A = [v.a v.b; v.c v.d]; [x, y] = meshgrid(linspace(-3, 3, 19)); u = A(1,1) * x + A(1,2) * y; w = A(2,1) * x + A(2,2) * y; k = max(hypot(u, w), 1e-9);
quiver(ax, x, y, u ./ k, w ./ k, 0.5, 'Color', '#58c4dd'); t = linspace(-4, 4, 500);
for s = linspace(0, 2 * pi, 13)
    p = zeros(2, numel(t)); for i = 1:numel(t), p(:, i) = real(expm(A * t(i)) * [1.5 * cos(s); 1.5 * sin(s)]); end
    p(:, any(abs(p) > 3)) = NaN; plot(ax, p(1, :), p(2, :), 'LineWidth', 1.8, 'Color', '#ffff00');
end
axis(ax, [-3 3 -3 3]); axis(ax, 'square'); xlabel(ax, '$x_1$', 'Interpreter', 'latex'); ylabel(ax, '$x_2$', 'Interpreter', 'latex');
exportgraphics(fig, output, 'Resolution', 160, 'BackgroundColor', 'current');
end
