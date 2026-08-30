function mouseMove2 (object, eventdata)
for x=1:10
x
C = get (gca, 'CurrentPoint');

% title(gca, ['(X,Y) = (', num2str(C(1,1)), ', ',num2str(C(1,2)), ')']);
x=round(C(1,2))
y=round(C(1,1))
pause(3)
end

clc